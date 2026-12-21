<?php

namespace App\Http\Controllers\Admin;

use App\Exports\VoucherReportExport;
use App\Http\Concerns\FormatsVoucherRequests;
use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\VoucherPeriod;
use App\Models\VoucherRequest;
use App\Services\VoucherReportService;
use App\Support\VoucherReportCards;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

/**
 * Laporan penggunaan & sisa voucher per departemen (Fisik dan Elektrik).
 * Admin: semua departemen. Sub Admin: departemen yang dipegang saja.
 */
class VoucherReportController extends Controller
{
    use FormatsVoucherRequests;

    private const PER_PAGE_OPTIONS = [10, 20, 50, 100];

    public function __construct(private readonly VoucherReportService $reports) {}

    public function index(Request $request): Response|StreamedResponse
    {
        $user = $request->user();
        $periods = VoucherPeriod::orderByDesc('start_date')->get(['id', 'name', 'start_date']);
        $endDates = VoucherPeriod::endDateMap();

        // period_id: kosong = periode aktif (atau terbaru), 'all' = semua periode.
        $periodParam = (string) $request->query('period_id', '');
        $period = match (true) {
            $periodParam === 'all' => null,
            $periodParam !== '' => $periods->firstWhere('id', (int) $periodParam),
            default => VoucherPeriod::current() ?? $periods->first(),
        };
        $allPeriods = $periodParam === 'all';
        $periodIds = $allPeriods ? null : ($period ? [$period->id] : []);

        $manageableDepartmentIds = $user->isAdmin() ? null : $user->managedDepartmentIds();
        $departmentId = $request->query('department_id') ?: 'all';
        $departmentIds = $departmentId !== 'all'
            ? array_values(array_intersect([(int) $departmentId], $manageableDepartmentIds ?? [(int) $departmentId]))
            : $manageableDepartmentIds;

        $type = in_array($request->query('type'), VoucherRequest::TYPES, true) ? $request->query('type') : 'all';
        $status = in_array($request->query('status'), VoucherRequest::STATUSES, true) ? $request->query('status') : 'all';
        $dateFrom = $this->dateParam($request->query('date_from'));
        $dateTo = $this->dateParam($request->query('date_to'));
        if ($dateFrom && $dateTo && $dateFrom > $dateTo) {
            [$dateFrom, $dateTo] = [$dateTo, $dateFrom];
        }
        $perPage = in_array((int) $request->query('per_page'), self::PER_PAGE_OPTIONS, true) ? (int) $request->query('per_page') : 20;

        $hasScope = $periodIds !== [];

        $detailQuery = VoucherRequest::query()
            ->manageableBy($user)
            ->when(! $hasScope, fn (Builder $q) => $q->whereRaw('1 = 0'))
            ->when($periodIds, fn (Builder $q) => $q->inPeriod($periodIds[0]))
            ->when($departmentId !== 'all', fn (Builder $q) => $q->inDepartment((int) $departmentId))
            ->when($type !== 'all', fn (Builder $q) => $q->ofType($type))
            ->when($status !== 'all', fn (Builder $q) => $q->where('status', $status))
            ->usageBetween($dateFrom, $dateTo);

        $periodSlug = $allPeriods ? 'semua-periode' : ($period ? Str::slug($period->name) : 'tanpa-periode');

        // export=details: hanya rincian request; export=1: laporan lengkap (ringkasan + rincian).
        if ($request->query('export') === 'details') {
            return (new VoucherReportExport(null, $detailQuery, [], $this->voucherRequestRelations()))
                ->download("rincian-request-voucher-{$periodSlug}-".now()->format('Y-m-d').'.xlsx');
        }

        $summary = $hasScope
            ? $this->reports->summary($periodIds, $departmentIds, $type, $dateFrom, $dateTo)
            : ['rows' => collect(), 'totals' => array_fill_keys(VoucherReportService::TOTAL_KEYS, 0), 'analytics' => []];

        $departments = Department::query()
            ->when($manageableDepartmentIds !== null, fn (Builder $q) => $q->whereIn('id', $manageableDepartmentIds))
            ->orderBy('code')
            ->get(['id', 'code', 'name']);

        if ($request->query('export') === '1') {
            $periodLabel = $allPeriods ? 'Semua periode' : ($period?->name ?? '-');

            return (new VoucherReportExport(
                $summary,
                $detailQuery,
                [
                    'Periode' => $periodLabel,
                    'Departemen' => $departmentId === 'all'
                        ? ($manageableDepartmentIds === null ? 'Semua departemen' : $departments->pluck('code')->join(', '))
                        : ($departments->firstWhere('id', (int) $departmentId)?->code ?? '-'),
                    'Jenis' => $type === 'all' ? 'Semua jenis' : VoucherRequest::TYPE_LABELS[$type],
                    'Status (rincian)' => $status === 'all' ? 'Semua status' : VoucherRequest::STATUS_LABELS[$status],
                    'Tanggal voucher' => $this->rangeLabel($dateFrom, $dateTo),
                ],
                $this->voucherRequestRelations(),
            ))->download("laporan-voucher-{$periodSlug}-".now()->format('Y-m-d').'.xlsx');
        }

        $details = (clone $detailQuery)
            ->with($this->voucherRequestRelations())
            ->latest('usage_date')
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString()
            ->through(fn (VoucherRequest $r) => $this->formatVoucherRequest($r));

        return Inertia::render('Admin/Vouchers/Report', [
            'periods' => $periods->map(fn (VoucherPeriod $p) => ['id' => $p->id, 'name' => $p->name])->values(),
            'period' => $period ? [
                'id' => $period->id,
                'name' => $period->name,
                'start_date' => $period->start_date->toDateString(),
                'end_date' => $endDates[$period->id] ?? null,
            ] : null,
            'allPeriods' => $allPeriods,
            'departments' => $departments,
            'filters' => [
                'period_id' => $allPeriods ? 'all' : ($period ? (string) $period->id : ''),
                'department_id' => (string) $departmentId,
                'type' => $type,
                'status' => $status,
                'date_from' => $dateFrom ?? '',
                'date_to' => $dateTo ?? '',
                'per_page' => (string) $perPage,
            ],
            'perPageOptions' => self::PER_PAGE_OPTIONS,
            'summary' => $summary['rows'],
            'totals' => $summary['totals'],
            'analytics' => $summary['analytics'],
            'trend' => $this->reports->trend($periodIds, $departmentIds, $type, $dateFrom, $dateTo),
            'cards' => [
                'catalog' => VoucherReportCards::catalog(),
                'enabled' => VoucherReportCards::enabled(),
            ],
            'details' => $details,
        ]);
    }

    /**
     * Admin memilih kartu ringkasan yang tampil di laporan.
     */
    public function updateCards(Request $request): RedirectResponse
    {
        abort_unless($request->user()->isAdmin(), 403);

        $data = $request->validate([
            'cards' => ['present', 'array'],
            'cards.*' => ['string', Rule::in(VoucherReportCards::keys())],
        ]);

        VoucherReportCards::save($data['cards'], $request->user()->id);

        return back()->with('success', 'Pilihan kartu laporan voucher disimpan.');
    }

    private function dateParam(mixed $value): ?string
    {
        if (! is_string($value) || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
            return null;
        }

        try {
            return Carbon::createFromFormat('!Y-m-d', $value)->toDateString();
        } catch (Throwable) {
            return null;
        }
    }

    private function rangeLabel(?string $from, ?string $to): string
    {
        $fmt = fn (string $d) => Carbon::parse($d)->format('d/m/Y');

        return match (true) {
            $from && $to => $fmt($from).' – '.$fmt($to),
            (bool) $from => 'Mulai '.$fmt($from),
            (bool) $to => 'Sampai '.$fmt($to),
            default => 'Semua tanggal',
        };
    }
}
