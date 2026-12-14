<?php

namespace App\Http\Controllers\Admin;

use App\Exceptions\VoucherException;
use App\Http\Concerns\FormatsVoucherRequests;
use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\User;
use App\Models\VoucherPeriod;
use App\Models\VoucherRequest;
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
        $search = trim((string) $request->query('search', ''));

        $base = VoucherRequest::query()
            ->manageableBy($user)
            ->when($periodId !== 'all', fn (Builder $q) => $q->inPeriod((int) $periodId))
            ->when($departmentId !== 'all', fn (Builder $q) => $q->inDepartment((int) $departmentId))
            ->when($search !== '', function (Builder $q) use ($search) {
                $term = '%'.$search.'%';
                $q->whereHas('user', fn (Builder $u) => $u->where(fn (Builder $w) => $w
                    ->where('name', 'like', $term)
                    ->orWhere('personal_number', 'like', $term)));
            });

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
            ->withQueryString()
            ->through(fn (VoucherRequest $r) => $this->formatVoucherRequest($r));

        return Inertia::render('Admin/Vouchers/Requests', [
            'requests' => $requests,
            'filters' => [
                'status' => $status,
                'period_id' => (string) $periodId,
                'department_id' => (string) $departmentId,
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

    public function approve(Request $request, VoucherRequest $voucherRequest): RedirectResponse
    {
        Gate::authorize('manage', $voucherRequest);

        try {
            $this->service->approve($request->user(), $voucherRequest);
        } catch (VoucherException $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'Request voucher divalidasi. Status: On Progress.');
    }

    public function cancel(Request $request, VoucherRequest $voucherRequest): RedirectResponse
    {
        Gate::authorize('manage', $voucherRequest);

        $data = $request->validate(
            ['cancel_reason' => ['required', 'string', 'max:500']],
            [
                'cancel_reason.required' => 'Alasan cancel wajib diisi.',
                'cancel_reason.max' => 'Alasan cancel maksimal 500 karakter.',
            ],
        );

        try {
            $this->service->cancelByManager($request->user(), $voucherRequest, trim($data['cancel_reason']));
        } catch (VoucherException $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'Request voucher dibatalkan. Kuota dikembalikan ke departemen.');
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
