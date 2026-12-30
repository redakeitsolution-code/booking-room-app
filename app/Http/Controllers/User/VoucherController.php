<?php

namespace App\Http\Controllers\User;

use App\Exceptions\VoucherException;
use App\Http\Concerns\FormatsVoucherRequests;
use App\Http\Controllers\Controller;
use App\Http\Requests\User\CompleteVoucherRequest;
use App\Http\Requests\User\SubmitVoucherRequest;
use App\Models\VoucherPeriod;
use App\Models\VoucherQuota;
use App\Models\VoucherRequest;
use App\Models\VoucherSerial;
use App\Services\VoucherRequestService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * "Voucher Saya": request voucher, batalkan, dan isi form penyelesaian.
 */
class VoucherController extends Controller
{
    use FormatsVoucherRequests;

    public function __construct(private readonly VoucherRequestService $service) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $period = VoucherPeriod::current();

        $departmentOptions = [];

        if ($period) {
            // [voucher_quota_id => [jenis yang masih Pending / On Progress]]: jenis itu belum bisa diajukan lagi
            $active = VoucherRequest::query()
                ->where('user_id', $user->id)
                ->whereIn('status', VoucherRequest::ACTIVE_STATUSES)
                ->get(['voucher_quota_id', 'type'])
                ->groupBy('voucher_quota_id')
                ->map(fn ($rows) => $rows->pluck('type')->all());

            $quotas = VoucherQuota::query()
                ->where('voucher_period_id', $period->id)
                ->where(fn ($q) => $q->where('quota', '>', 0)->orWhere('electric_budget', '>', 0))
                ->whereHas('department', fn ($q) => $q->where('is_active', true))
                ->with('department:id,code,name')
                ->withUsage()
                ->get();

            $availableSerials = VoucherSerial::availableByQuota($quotas->modelKeys());

            $departmentOptions = $quotas
                ->sortBy(fn (VoucherQuota $q) => $q->department->code)
                ->map(fn (VoucherQuota $q) => [
                    'department_id' => $q->department->id,
                    'code' => $q->department->code,
                    'name' => $q->department->name,
                    'physical' => [
                        'quota' => $q->quota,
                        'used' => $q->usedCount(),
                        'remaining' => $q->remaining(),
                        'serials' => $availableSerials[$q->id] ?? [],
                        'has_active' => in_array(VoucherRequest::TYPE_PHYSICAL, $active[$q->id] ?? [], true),
                    ],
                    'electric' => [
                        'budget' => $q->electric_budget,
                        'used' => $q->electricUsed(),
                        'remaining' => $q->electricRemaining(),
                        'has_active' => in_array(VoucherRequest::TYPE_ELECTRIC, $active[$q->id] ?? [], true),
                    ],
                ])
                ->values()
                ->all();
        }

        $requests = VoucherRequest::query()
            ->where('user_id', $user->id)
            ->with($this->voucherRequestRelations())
            ->latest('id')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (VoucherRequest $r) => $this->formatVoucherRequest($r));

        return Inertia::render('User/Vouchers/Index', [
            'activePeriod' => $period ? [
                'id' => $period->id,
                'name' => $period->name,
                'start_date' => $period->start_date->toDateString(),
                'end_date' => $period->endDate()?->toDateString(),
            ] : null,
            'departmentOptions' => $departmentOptions,
            'maxSheets' => VoucherRequest::MAX_SHEETS,
            'requests' => $requests,
        ]);
    }

    public function store(SubmitVoucherRequest $request): RedirectResponse
    {
        try {
            $voucher = $this->service->submit($request->user(), $request->validated());
        } catch (VoucherException $e) {
            return back()->with('error', $e->getMessage())->withInput();
        }

        $sheets = $voucher->isPhysical() ? " ({$voucher->quantity} lembar)" : '';

        return redirect()
            ->route('user.vouchers.index')
            ->with('success', "Request voucher {$voucher->typeLabel()}{$sheets} ke {$voucher->quota->department->code} berhasil diajukan dengan {$voucher->voucherNumbersLabel()}. Status: Pending, menunggu validasi.");
    }

    public function cancel(Request $request, VoucherRequest $voucherRequest): RedirectResponse
    {
        Gate::authorize('cancelOwn', $voucherRequest);

        $serialIds = $request->validate($this->cancelSerialRules())['serial_ids'] ?? null;

        try {
            $cancelled = $this->service->cancelByOwner($request->user(), $voucherRequest, $serialIds);
        } catch (VoucherException $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', $this->cancelMessage($cancelled, $serialIds));
    }

    /**
     * Form penyelesaian. Dipakai juga oleh Admin / Sub Admin (bypass) dari
     * halaman kelola request; policy menentukan siapa yang boleh.
     */
    public function complete(CompleteVoucherRequest $request, VoucherRequest $voucherRequest): RedirectResponse
    {
        Gate::authorize('complete', $voucherRequest);

        try {
            $this->service->complete($request->user(), $voucherRequest, $request->validated('sheets'));
        } catch (VoucherException $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'Form penyelesaian tersimpan. Status voucher: Done.');
    }

    /** Foto satu lembar Fisik (`$serial`), atau foto request (Elektrik dan request lama). */
    public function photo(VoucherRequest $voucherRequest, ?int $serial = null): StreamedResponse
    {
        Gate::authorize('viewPhoto', $voucherRequest);

        $disk = Storage::disk(VoucherRequestService::PHOTO_DISK);

        $path = $serial === null
            ? $voucherRequest->photo_path
            : $voucherRequest->serials()->findOrFail($serial)->photo_path;

        abort_unless($path && $disk->exists($path), 404);

        return $disk->response($path);
    }
}
