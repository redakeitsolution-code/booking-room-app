<?php

namespace App\Http\Controllers\Admin;

use App\Exceptions\VoucherException;
use App\Http\Concerns\FormatsVoucherRequests;
use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\User;
use App\Models\VoucherPeriod;
use App\Models\VoucherRequest;
use App\Models\VoucherSerial;
use App\Services\VoucherRequestService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Daftar request voucher untuk Admin (semua departemen) dan
 * Sub Admin (departemen yang dipegang): validasi, cancel, dan
 * mengisi form penyelesaian atas nama user.
 */
class VoucherRequestController extends Controller
{
    use FormatsVoucherRequests;

    public function __construct(private readonly VoucherRequestService $service) {}

    public function index(Request $request): Response
    {
        $user = $request->user();

        $status = in_array($request->query('status'), VoucherRequest::STATUSES, true) ? $request->query('status') : 'all';
        $periodId = $request->query('period_id', VoucherPeriod::current()?->id ?? 'all');
        $periodId = ($periodId === '' || $periodId === null) ? 'all' : $periodId;
        $departmentId = $request->query('department_id') ?: 'all';
        $type = in_array($request->query('type'), VoucherRequest::TYPES, true) ? $request->query('type') : 'all';
        $search = trim((string) $request->query('search', ''));

        $base = VoucherRequest::query()
            ->manageableBy($user)
            ->when($periodId !== 'all', fn (Builder $q) => $q->inPeriod((int) $periodId))
            ->when($departmentId !== 'all', fn (Builder $q) => $q->inDepartment((int) $departmentId))
            ->when($type !== 'all', fn (Builder $q) => $q->ofType($type))
            ->when($search !== '', fn (Builder $q) => $q->search($search));

        $statusCounts = (clone $base)
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $requests = (clone $base)
            ->when($status !== 'all', fn (Builder $q) => $q->where('status', $status))
            ->with($this->voucherRequestRelations())
            // Yang butuh tindakan di atas: Pending, lalu On Progress
            ->orderByRaw("CASE status WHEN 'pending' THEN 0 WHEN 'on_progress' THEN 1 WHEN 'done' THEN 2 ELSE 3 END")
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        $availableSerials = $this->availableSerials($requests->getCollection());
        $requests->through(fn (VoucherRequest $r) => $this->formatVoucherRequest($r));

        return Inertia::render('Admin/Vouchers/Requests', [
            'requests' => $requests,
            'availableSerials' => $availableSerials,
            'filters' => [
                'status' => $status,
                'period_id' => (string) $periodId,
                'department_id' => (string) $departmentId,
                'type' => $type,
                'search' => $search,
            ],
            'statusCounts' => [
                'all' => (int) $statusCounts->sum(),
                ...collect(VoucherRequest::STATUSES)->mapWithKeys(fn ($s) => [$s => (int) ($statusCounts[$s] ?? 0)]),
            ],
            'periods' => VoucherPeriod::orderByDesc('start_date')->get(['id', 'name']),
            'departments' => $this->manageableDepartments($user),
        ]);
    }

    /**
     * Nomor seri yang bisa dipilih saat validasi, untuk request Fisik lama di halaman
     * ini yang masih Pending tanpa nomor (diajukan sebelum user memilih nomor sendiri).
     *
     * @param  \Illuminate\Support\Collection<int, VoucherRequest>  $requests
     * @return array<int, list<string>> id request => nomor seri tersedia
     */
    protected function availableSerials($requests): array
    {
        $unnumbered = $requests->filter(fn (VoucherRequest $r) => $r->isPending() && $r->isPhysical() && $r->serials->isEmpty());

        if ($unnumbered->isEmpty()) {
            return [];
        }

        $available = VoucherSerial::availableByQuota($unnumbered->pluck('voucher_quota_id')->unique()->values()->all());

        return $unnumbered->mapWithKeys(fn (VoucherRequest $r) => [$r->id => $available[$r->voucher_quota_id] ?? []])->all();
    }

    public function approve(Request $request, VoucherRequest $voucherRequest): RedirectResponse
    {
        Gate::authorize('manage', $voucherRequest);

        $data = $request->validate(
            ['serial_number' => ['nullable', 'string', 'max:50']],
            ['serial_number.max' => 'Nomor seri maksimal 50 karakter.'],
        );

        try {
            $validated = $this->service->approve($request->user(), $voucherRequest, $data['serial_number'] ?? null);
        } catch (VoucherException $e) {
            // Pesan di field supaya tampil di modal validasi (mis. nomor seri baru saja dipakai).
            return back()->withErrors(['serial_number' => $e->getMessage()])->with('error', $e->getMessage());
        }

        return back()->with('success', "Request voucher divalidasi dengan {$validated->voucherNumbersLabel()}. Status: On Progress.");
    }

    public function cancel(Request $request, VoucherRequest $voucherRequest): RedirectResponse
    {
        Gate::authorize('manage', $voucherRequest);

        $data = $request->validate(
            ['cancel_reason' => ['required', 'string', 'max:500'], ...$this->cancelSerialRules()],
            [
                'cancel_reason.required' => 'Alasan cancel wajib diisi.',
                'cancel_reason.max' => 'Alasan cancel maksimal 500 karakter.',
            ],
        );

        try {
            $cancelled = $this->service->cancelByManager($request->user(), $voucherRequest, trim($data['cancel_reason']), $data['serial_ids'] ?? null);
        } catch (VoucherException $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', $this->cancelMessage($cancelled, $data['serial_ids'] ?? null));
    }

    /**
     * @return \Illuminate\Support\Collection<int, Department>
     */
    protected function manageableDepartments(User $user)
    {
        return Department::query()
            ->when(! $user->isAdmin(), fn (Builder $q) => $q->whereIn('id', $user->managedDepartmentIds()))
            ->orderBy('code')
            ->get(['id', 'code', 'name']);
    }
}
