<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\VoucherPeriodRequest;
use App\Models\Department;
use App\Models\VoucherPeriod;
use App\Models\VoucherQuota;
use App\Models\VoucherRequest;
use App\Services\VoucherStockService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Admin: buat periode voucher dan bagikan jatah tiap departemen. Fisik: nomor seri per
 * lembar (kuota = banyaknya nomor). Elektrik: budget dalam Rupiah.
 */
class VoucherPeriodController extends Controller
{
    public function __construct(private readonly VoucherStockService $stock) {}

    public function index(): Response
    {
        $currentId = VoucherPeriod::current()?->id;
        $endDates = VoucherPeriod::endDateMap();

        $periods = VoucherPeriod::query()
            ->with(['quotas' => fn ($q) => $q->withUsage()->with(['department:id,code,name', 'serials' => fn ($s) => $s->orderBy('id')])])
            ->withCount('requests')
            ->orderByDesc('start_date')
            ->get();

        $physicalRequests = VoucherRequest::query()
            ->ofType(VoucherRequest::TYPE_PHYSICAL)
            ->where('status', '!=', VoucherRequest::STATUS_CANCELLED)
            ->with('serials:id,voucher_request_id,serial_number')
            ->get(['id', 'voucher_quota_id', 'status', 'quantity'])
            ->groupBy('voucher_quota_id');

        $periods = $periods
            ->map(function (VoucherPeriod $p) use ($currentId, $endDates, $physicalRequests) {
                $quotas = $p->quotas
                    ->sortBy(fn (VoucherQuota $q) => $q->department->code)
                    ->map(fn (VoucherQuota $q) => [
                        'department_id' => $q->department_id,
                        'code' => $q->department->code,
                        'name' => $q->department->name,
                        'quota' => $q->quota,
                        'used' => (int) $q->used_count,
                        'pending' => (int) $q->pending_count,
                        'on_progress' => (int) $q->on_progress_count,
                        'done' => (int) $q->done_count,
                        'remaining' => $q->remaining(),
                        'electric_budget' => $q->electric_budget,
                        'electric_used' => $q->electricUsed(),
                        'electric_count' => (int) $q->electric_count,
                        'electric_remaining' => $q->electricRemaining(),
                        ...$this->serialProps($q, $physicalRequests->get($q->id, collect())),
                    ])
                    ->values();

                return [
                    'id' => $p->id,
                    'name' => $p->name,
                    'start_date' => $p->start_date->toDateString(),
                    'end_date' => $endDates[$p->id] ?? null,
                    'phase' => $p->phase($currentId),
                    'total_quota' => $quotas->sum('quota'),
                    'total_used' => $quotas->sum('used'),
                    'total_electric_budget' => $quotas->sum('electric_budget'),
                    'total_electric_used' => $quotas->sum('electric_used'),
                    'has_requests' => $p->requests_count > 0,
                    'quotas' => $quotas,
                ];
            });

        return Inertia::render('Admin/Vouchers/Periods', [
            'periods' => $periods,
            'departments' => Department::orderBy('code')->get(['id', 'code', 'name', 'is_active']),
        ]);
    }

    /**
     * Nomor seri Fisik satu departemen, dan kuota lama yang belum punya nomor seri.
     *
     * @param  Collection<int, VoucherRequest>  $physicalRequests  request Fisik yang belum di-Cancel
     * @return array<string, mixed>
     */
    private function serialProps(VoucherQuota $quota, Collection $physicalRequests): array
    {
        $numbers = $quota->serials->pluck('serial_number');
        $unnumbered = $physicalRequests
            ->filter(fn (VoucherRequest $r) => $r->status !== VoucherRequest::STATUS_PENDING && $r->serials->isEmpty())
            ->sum('quantity');

        return [
            'serials' => $numbers,
            'used_serials' => $numbers->intersect($physicalRequests->flatMap(fn (VoucherRequest $r) => $r->serials->pluck('serial_number')))->values(),
            'physical_missing' => max(0, $quota->quota - $numbers->count() - $unnumbered),
        ];
    }

    public function store(VoucherPeriodRequest $request): RedirectResponse
    {
        DB::transaction(function () use ($request) {
            $period = VoucherPeriod::create([
                ...$request->safe()->only(['name', 'start_date']),
                'created_by' => $request->user()->id,
            ]);

            $this->stock->sync($period, $request->validated('quotas'));
        });

        return redirect()->route('admin.voucher-periods.index')->with('success', 'Periode voucher dibuat dan jatah sudah dibagikan ke departemen.');
    }

    public function update(VoucherPeriodRequest $request, VoucherPeriod $voucherPeriod): RedirectResponse
    {
        DB::transaction(function () use ($request, $voucherPeriod) {
            $voucherPeriod->update($request->safe()->only(['name', 'start_date']));
            $this->stock->sync($voucherPeriod, $request->validated('quotas'));
        });

        return redirect()->route('admin.voucher-periods.index')->with('success', 'Periode voucher diperbarui.');
    }

    public function destroy(VoucherPeriod $voucherPeriod): RedirectResponse
    {
        if ($voucherPeriod->requests()->exists()) {
            return back()->with('error', 'Periode ini sudah punya request voucher sehingga tidak dapat dihapus.');
        }

        $voucherPeriod->delete();

        return redirect()->route('admin.voucher-periods.index')->with('success', 'Periode voucher dihapus.');
    }
}
