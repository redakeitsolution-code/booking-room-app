<?php

namespace App\Http\Controllers\Admin;

use App\Http\Concerns\FormatsVoucherRequests;
use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\VoucherPeriod;
use App\Models\VoucherQuota;
use App\Models\VoucherRequest;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Laporan penggunaan & sisa voucher per departemen.
 * Admin: semua departemen. Sub Admin: departemen yang dipegang saja.
 */
class VoucherReportController extends Controller
{
    use FormatsVoucherRequests;

    public function index(Request $request): Response|StreamedResponse
    {
        $user = $request->user();
        $periods = VoucherPeriod::orderByDesc('start_date')->get(['id', 'name', 'start_date', 'end_date']);

        $period = $request->filled('period_id')
            ? $periods->firstWhere('id', (int) $request->query('period_id'))
            : (VoucherPeriod::current() ?? $periods->first());

        $departmentId = $request->query('department_id') ?: 'all';
        $status = in_array($request->query('status'), VoucherRequest::STATUSES, true) ? $request->query('status') : 'all';

        $manageableDepartmentIds = $user->isAdmin() ? null : $user->managedDepartmentIds();

        $detailQuery = VoucherRequest::query()
            ->manageableBy($user)
            ->when($period, fn (Builder $q) => $q->inPeriod($period->id), fn (Builder $q) => $q->whereRaw('1 = 0'))
            ->when($departmentId !== 'all', fn (Builder $q) => $q->inDepartment((int) $departmentId))
            ->when($status !== 'all', fn (Builder $q) => $q->where('status', $status));

        if ($request->query('export') === '1') {
            $slug = $period ? Str::slug($period->name) : 'tanpa-periode';

            return $this->exportVoucherRequestsCsv($detailQuery, "laporan-voucher-{$slug}-".now()->format('Y-m-d').'.csv');
        }

        $summary = $period
            ? VoucherQuota::query()
                ->where('voucher_period_id', $period->id)
                ->when($manageableDepartmentIds !== null, fn (Builder $q) => $q->whereIn('department_id', $manageableDepartmentIds))
                ->when($departmentId !== 'all', fn (Builder $q) => $q->where('department_id', (int) $departmentId))
                ->with('department:id,code,name')
                ->withUsage()
                ->get()
                ->sortBy(fn (VoucherQuota $q) => $q->department->code)
                ->map(fn (VoucherQuota $q) => [
                    'department_id' => $q->department_id,
                    'code' => $q->department->code,
                    'name' => $q->department->name,
                    'quota' => $q->quota,
                    'pending' => (int) $q->pending_count,
                    'on_progress' => (int) $q->on_progress_count,
                    'done' => (int) $q->done_count,
                    'used' => (int) $q->used_count,
                    'remaining' => $q->remaining(),
                ])
                ->values()
            : collect();

        $details = (clone $detailQuery)
            ->with($this->voucherRequestRelations())
            ->latest('id')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (VoucherRequest $r) => $this->formatVoucherRequest($r));

        return Inertia::render('Admin/Vouchers/Report', [
            'periods' => $periods->map(fn (VoucherPeriod $p) => ['id' => $p->id, 'name' => $p->name])->values(),
            'period' => $period ? [
                'id' => $period->id,
                'name' => $period->name,
                'start_date' => $period->start_date->toDateString(),
                'end_date' => $period->end_date->toDateString(),
            ] : null,
            'departments' => Department::query()
                ->when($manageableDepartmentIds !== null, fn (Builder $q) => $q->whereIn('id', $manageableDepartmentIds))
                ->orderBy('code')
                ->get(['id', 'code', 'name']),
            'filters' => [
                'period_id' => $period ? (string) $period->id : '',
                'department_id' => (string) $departmentId,
                'status' => $status,
            ],
            'summary' => $summary,
            'totals' => [
                'quota' => $summary->sum('quota'),
                'pending' => $summary->sum('pending'),
                'on_progress' => $summary->sum('on_progress'),
                'done' => $summary->sum('done'),
                'used' => $summary->sum('used'),
                'remaining' => $summary->sum('remaining'),
            ],
            'details' => $details,
        ]);
    }
}
