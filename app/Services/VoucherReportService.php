<?php

namespace App\Services;

use App\Models\Department;
use App\Models\VoucherQuota;
use App\Models\VoucherRequest;
use Carbon\CarbonImmutable;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Angka Laporan Voucher per departemen. Dipakai halaman laporan dan export Excel,
 * supaya keduanya selalu sama.
 *
 * Aturan filter:
 * - Periode, departemen, dan jenis berlaku untuk semua angka.
 * - Rentang tanggal (tanggal voucher) berlaku untuk angka berbasis request:
 *   jumlah request, status, terpakai, dan nominal.
 * - Jatah (kuota / budget), sisa, dan persentase pemakaian selalu dihitung dari
 *   seluruh periode yang dipilih, karena jatah tidak punya tanggal. Dengan begitu
 *   "Sisa" tetap sisa yang sebenarnya.
 */
class VoucherReportService
{
    /** Kolom angka per departemen yang dijumlahkan menjadi baris Total. */
    public const TOTAL_KEYS = [
        'physical_quota', 'physical_pending', 'physical_on_progress', 'physical_done', 'physical_used', 'physical_used_total', 'physical_remaining',
        'electric_budget', 'electric_count', 'electric_pending', 'electric_on_progress', 'electric_done', 'electric_used', 'electric_used_total', 'electric_remaining',
        'request_count', 'pending', 'on_progress', 'done', 'cancelled', 'total_nominal',
    ];

    /** Rentang data sampai sekian hari digambar per hari, selebihnya per bulan. */
    private const TREND_MAX_DAYS = 62;

    /**
     * @param  list<int>|null  $periodIds  null = semua periode
     * @param  list<int>|null  $departmentIds  null = semua departemen
     * @param  string  $type  all | physical | electric
     * @return array{rows: Collection<int, array<string, mixed>>, totals: array<string, int>, analytics: array<string, mixed>}
     */
    public function summary(?array $periodIds, ?array $departmentIds, string $type = 'all', ?string $from = null, ?string $to = null): array
    {
        $includePhysical = $type !== VoucherRequest::TYPE_ELECTRIC;
        $includeElectric = $type !== VoucherRequest::TYPE_PHYSICAL;
        $rangeActive = $from !== null || $to !== null;

        $allocations = VoucherQuota::query()
            ->when($periodIds !== null, fn ($q) => $q->whereIn('voucher_period_id', $periodIds))
            ->when($departmentIds !== null, fn ($q) => $q->whereIn('department_id', $departmentIds))
            ->groupBy('department_id')
            ->selectRaw('department_id, SUM(quota) as quota_sum, SUM(electric_budget) as budget_sum')
            ->get()
            ->keyBy('department_id');

        $usage = $this->usage($periodIds, $departmentIds, $type, $from, $to);
        $fullUsage = $rangeActive ? $this->usage($periodIds, $departmentIds, $type, null, null) : $usage;

        $departmentIdsInReport = $allocations->keys()->merge($usage->pluck('department_id'))->map(fn ($id) => (int) $id)->unique();

        $rows = Department::query()
            ->whereIn('id', $departmentIdsInReport)
            ->orderBy('code')
            ->get(['id', 'code', 'name'])
            ->map(function (Department $d) use ($allocations, $usage, $fullUsage, $includePhysical, $includeElectric) {
                $alloc = $allocations->get($d->id);
                $u = $usage->where('department_id', $d->id);
                $full = $fullUsage->where('department_id', $d->id);

                $amount = fn (Collection $set, string $column, ?string $t, array $statuses) => (int) $set
                    ->when($t, fn ($c) => $c->where('type', $t))
                    ->whereIn('status', $statuses)
                    ->sum($column);
                // Jumlah request; untuk Fisik pakai $sheets (satu request bisa beberapa lembar).
                $count = fn (Collection $set, ?string $t, array $statuses) => $amount($set, 'cnt', $t, $statuses);
                $sheets = fn (Collection $set, array $statuses) => $amount($set, 'qty', VoucherRequest::TYPE_PHYSICAL, $statuses);

                $active = [VoucherRequest::STATUS_PENDING, VoucherRequest::STATUS_ON_PROGRESS, VoucherRequest::STATUS_DONE];
                $electric = VoucherRequest::TYPE_ELECTRIC;

                $quota = $includePhysical ? (int) ($alloc->quota_sum ?? 0) : 0;
                $budget = $includeElectric ? (int) ($alloc->budget_sum ?? 0) : 0;
                $physicalUsedTotal = $sheets($full, $active);
                $electricUsedTotal = $amount($full, 'amount', $electric, $active);

                return [
                    'department_id' => $d->id,
                    'code' => $d->code,
                    'name' => $d->name,

                    'physical_quota' => $quota,
                    'physical_pending' => $sheets($u, [VoucherRequest::STATUS_PENDING]),
                    'physical_on_progress' => $sheets($u, [VoucherRequest::STATUS_ON_PROGRESS]),
                    'physical_done' => $sheets($u, [VoucherRequest::STATUS_DONE]),
                    'physical_used' => $sheets($u, $active),
                    'physical_used_total' => $physicalUsedTotal,
                    'physical_remaining' => max(0, $quota - $physicalUsedTotal),

                    'electric_budget' => $budget,
                    'electric_count' => $count($u, $electric, $active),
                    'electric_pending' => $amount($u, 'amount', $electric, [VoucherRequest::STATUS_PENDING]),
                    'electric_on_progress' => $amount($u, 'amount', $electric, [VoucherRequest::STATUS_ON_PROGRESS]),
                    'electric_done' => $amount($u, 'amount', $electric, [VoucherRequest::STATUS_DONE]),
                    'electric_used' => $amount($u, 'amount', $electric, $active),
                    'electric_used_total' => $electricUsedTotal,
                    'electric_remaining' => max(0, $budget - $electricUsedTotal),

                    'request_count' => $count($u, null, $active),
                    'pending' => $count($u, null, [VoucherRequest::STATUS_PENDING]),
                    'on_progress' => $count($u, null, [VoucherRequest::STATUS_ON_PROGRESS]),
                    'done' => $count($u, null, [VoucherRequest::STATUS_DONE]),
                    'cancelled' => $count($u, null, [VoucherRequest::STATUS_CANCELLED]),
                    'total_nominal' => $amount($u, 'nominal', null, [VoucherRequest::STATUS_DONE]),
                ];
            })
            ->values();

        $totals = [];
        foreach (self::TOTAL_KEYS as $key) {
            $totals[$key] = (int) $rows->sum($key);
        }

        return [
            'rows' => $rows,
            'totals' => $totals,
            'analytics' => $this->analytics($rows, $totals),
        ];
    }

    /**
     * Tren per tanggal voucher untuk grafik garis: jumlah request (Pending + On Progress
     * + Done) dan nominal (Done) per jenis. Definisinya sama dengan summary(), jadi
     * jumlah semua titik = angka di baris Total. Tanggal tanpa request diisi 0.
     *
     * @param  list<int>|null  $periodIds  null = semua periode
     * @param  list<int>|null  $departmentIds  null = semua departemen
     * @param  string  $type  all | physical | electric
     * @return array{granularity: 'day'|'month', points: list<array<string, string|int>>}
     */
    public function trend(?array $periodIds, ?array $departmentIds, string $type = 'all', ?string $from = null, ?string $to = null): array
    {
        $rows = $this->requestQuery($periodIds, $departmentIds, $type, $from, $to)
            ->where('r.status', '!=', VoucherRequest::STATUS_CANCELLED)
            ->groupBy('r.usage_date', 'r.type')
            ->orderBy('r.usage_date')
            ->selectRaw('r.usage_date, r.type, COUNT(*) as cnt, COALESCE(SUM(CASE WHEN r.status = ? THEN r.nominal ELSE 0 END), 0) as nominal', [VoucherRequest::STATUS_DONE])
            ->get();

        if ($rows->isEmpty()) {
            return ['granularity' => 'day', 'points' => []];
        }

        $first = CarbonImmutable::parse($rows->first()->usage_date)->startOfDay();
        $last = CarbonImmutable::parse($rows->last()->usage_date)->startOfDay();
        $byMonth = $first->diffInDays($last) > self::TREND_MAX_DAYS;
        $bucket = fn (CarbonImmutable $d) => ($byMonth ? $d->startOfMonth() : $d)->toDateString();

        $points = [];
        for ($d = $byMonth ? $first->startOfMonth() : $first; $d <= $last; $d = $byMonth ? $d->addMonth() : $d->addDay()) {
            $points[$d->toDateString()] = [
                'date' => $d->toDateString(),
                'physical_count' => 0, 'electric_count' => 0,
                'physical_nominal' => 0, 'electric_nominal' => 0,
            ];
        }

        foreach ($rows as $row) {
            $key = $bucket(CarbonImmutable::parse($row->usage_date));
            $points[$key]["{$row->type}_count"] += (int) $row->cnt;
            $points[$key]["{$row->type}_nominal"] += (int) $row->nominal;
        }

        return ['granularity' => $byMonth ? 'month' : 'day', 'points' => array_values($points)];
    }

    /**
     * Request voucher (r) + jatahnya (q) sesuai filter laporan.
     */
    private function requestQuery(?array $periodIds, ?array $departmentIds, string $type, ?string $from, ?string $to): Builder
    {
        return DB::table('voucher_requests as r')
            ->join('voucher_quotas as q', 'q.id', '=', 'r.voucher_quota_id')
            ->when($periodIds !== null, fn ($x) => $x->whereIn('q.voucher_period_id', $periodIds))
            ->when($departmentIds !== null, fn ($x) => $x->whereIn('q.department_id', $departmentIds))
            ->when($type !== 'all', fn ($x) => $x->where('r.type', $type))
            ->when($from, fn ($x) => $x->whereDate('r.usage_date', '>=', $from))
            ->when($to, fn ($x) => $x->whereDate('r.usage_date', '<=', $to));
    }

    /**
     * Jumlah request, lembar Fisik, nominal Elektrik yang diajukan, dan nominal Done
     * per departemen × jenis × status.
     */
    private function usage(?array $periodIds, ?array $departmentIds, string $type, ?string $from, ?string $to): Collection
    {
        return $this->requestQuery($periodIds, $departmentIds, $type, $from, $to)
            ->groupBy('q.department_id', 'r.type', 'r.status')
            ->selectRaw('q.department_id, r.type, r.status, COUNT(*) as cnt, COALESCE(SUM(r.quantity), 0) as qty, COALESCE(SUM(r.amount), 0) as amount, COALESCE(SUM(r.nominal), 0) as nominal')
            ->get()
            ->map(fn ($row) => (object) [
                'department_id' => (int) $row->department_id,
                'type' => $row->type,
                'status' => $row->status,
                'cnt' => (int) $row->cnt,
                'qty' => (int) $row->qty,
                'amount' => (int) $row->amount,
                'nominal' => (int) $row->nominal,
            ]);
    }

    /**
     * @param  Collection<int, array<string, mixed>>  $rows
     * @param  array<string, int>  $totals
     * @return array<string, mixed>
     */
    private function analytics(Collection $rows, array $totals): array
    {
        $rate = fn (int $part, int $whole) => $whole > 0 ? round($part / $whole * 100, 1) : null;

        $top = $rows->filter(fn ($r) => $r['request_count'] > 0)
            ->sortByDesc(fn ($r) => [$r['request_count'], $r['total_nominal']])
            ->first();

        return [
            'physical_usage_rate' => $rate($totals['physical_used_total'] ?? 0, $totals['physical_quota'] ?? 0),
            'electric_usage_rate' => $rate($totals['electric_used_total'] ?? 0, $totals['electric_budget'] ?? 0),
            'completion_rate' => $rate($totals['done'] ?? 0, $totals['request_count'] ?? 0),
            'avg_nominal' => ($totals['done'] ?? 0) > 0 ? (int) round(($totals['total_nominal'] ?? 0) / $totals['done']) : null,
            'top_department' => $top ? ['code' => $top['code'], 'name' => $top['name'], 'request_count' => $top['request_count']] : null,
        ];
    }
}
