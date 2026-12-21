<?php

namespace App\Http\Controllers\User;

use App\Exceptions\VoucherException;
use App\Http\Concerns\FormatsVoucherRequests;
use App\Http\Controllers\Controller;
use App\Http\Requests\User\CompleteVoucherRequest;
use App\Http\Requests\User\SubmitVoucherRequest;
use App\Models\VoucherDenomination;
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
            // [voucher_quota_id => [jenis yang sudah diajukan]] untuk aturan 1x per jenis per departemen
            $requested = VoucherRequest::query()
                ->where('user_id', $user->id)
                ->where('status', '!=', VoucherRequest::STATUS_CANCELLED)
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
                        'already_requested' => in_array(VoucherRequest::TYPE_PHYSICAL, $requested[$q->id] ?? [], true),
                    ],
                    'electric' => [
                        'budget' => $q->electric_budget,
                        'used' => $q->electricUsed(),
                        'remaining' => $q->electricRemaining(),
                        'already_requested' => in_array(VoucherRequest::TYPE_ELECTRIC, $requested[$q->id] ?? [], true),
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
            'denominations' => VoucherDenomination::activeAmounts(),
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

        return redirect()
            ->route('user.vouchers.index')
            ->with('success', "Request voucher {$voucher->typeLabel()} ke {$voucher->quota->department->code} berhasil diajukan dengan nomor seri {$voucher->serial_number}. Status: Pending, menunggu validasi.");
    }

    public function cancel(Request $request, VoucherRequest $voucherRequest): RedirectResponse
    {
        Gate::authorize('cancelOwn', $voucherRequest);

        try {
            $this->service->cancelByOwner($request->user(), $voucherRequest);
        } catch (VoucherException $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'Request voucher dibatalkan. Kuota dikembalikan ke departemen.');
    }

    /**
     * Form penyelesaian. Dipakai juga oleh Admin / Sub Admin (bypass) dari
     * halaman kelola request; policy menentukan siapa yang boleh.
     */
    public function complete(CompleteVoucherRequest $request, VoucherRequest $voucherRequest): RedirectResponse
    {
        Gate::authorize('complete', $voucherRequest);

        try {
            $this->service->complete(
                $request->user(),
                $voucherRequest,
                $request->safe()->only(['nominal', 'hull_number', 'driver_name']),
                $request->file('photo'),
            );
        } catch (VoucherException $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'Form penyelesaian tersimpan. Status voucher: Done.');
    }

    public function photo(VoucherRequest $voucherRequest): StreamedResponse
    {
        Gate::authorize('viewPhoto', $voucherRequest);

        $disk = Storage::disk(VoucherRequestService::PHOTO_DISK);

        abort_unless($voucherRequest->photo_path && $disk->exists($voucherRequest->photo_path), 404);

        return $disk->response($voucherRequest->photo_path);
    }
}
