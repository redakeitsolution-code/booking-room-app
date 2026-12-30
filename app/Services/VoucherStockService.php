<?php

namespace App\Services;

use App\Models\VoucherPeriod;
use App\Models\VoucherQuota;
use App\Models\VoucherRequest;
use App\Models\VoucherRequestSerial;
use App\Models\VoucherSerial;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Jatah voucher per departemen di satu periode:
 * - Fisik: daftar nomor seri lembarnya; kuota = banyaknya nomor. Request lama yang
 *   sudah divalidasi tanpa nomor seri ikut dihitung, supaya kuota tidak kurang dari
 *   yang sudah terpakai.
 * - Elektrik: budget dalam Rupiah; Nomor Request-nya digenerate saat request diajukan.
 *
 * Kuota Fisik dibiarkan apa adanya bila daftar nomornya tidak berubah. Dengan begitu
 * kuota dari sebelum ada stok nomor tidak hilang saat Admin hanya mengganti nama
 * periode atau budget Elektrik.
 */
class VoucherStockService
{
    /**
     * @param  list<array{department_id:int, numbers:list<string>, electric_budget:int}>  $rows
     *
     * @throws ValidationException dengan key `quotas.{i}.numbers` atau `quotas.{i}.electric_budget`
     */
    public function sync(VoucherPeriod $period, array $rows): void
    {
        DB::transaction(function () use ($period, $rows) {
            // Kunci jatah periode ini supaya tidak balapan dengan submit / validasi request.
            $quotas = VoucherQuota::query()
                ->where('voucher_period_id', $period->id)
                ->lockForUpdate()
                ->get()
                ->keyBy('department_id');
            $current = VoucherSerial::query()->where('voucher_period_id', $period->id)->get();

            $changes = [];
            foreach ($rows as $i => $row) {
                $quota = $quotas->get((int) $row['department_id']);
                $budget = (int) $row['electric_budget'];
                $wanted = collect($row['numbers'])->keyBy(fn (string $number) => $number);
                $existing = $current->where('voucher_quota_id', $quota?->id)->keyBy('serial_number');

                $added = $wanted->diffKeys($existing);
                $removed = $existing->diffKeys($wanted);

                if ($added->isNotEmpty() || $removed->isNotEmpty() || $budget !== (int) $quota?->electric_budget) {
                    $changes[$i] = [
                        'department_id' => (int) $row['department_id'],
                        ...compact('quota', 'budget', 'wanted', 'added', 'removed'),
                    ];
                }
            }

            $this->guard($changes, $current);

            // Hapus dulu dari semua departemen, supaya nomor bisa dipindah antar departemen.
            VoucherSerial::query()->whereKey(collect($changes)->flatMap(fn ($c) => $c['removed']->pluck('id'))->all())->delete();

            foreach ($changes as $change) {
                $this->apply($period, $change);
            }
        });
    }

    /**
     * Tolak perubahan yang merusak request yang sudah ada.
     *
     * @param  array<int, array<string, mixed>>  $changes
     * @param  Collection<int, VoucherSerial>  $current
     */
    private function guard(array $changes, Collection $current): void
    {
        $changed = collect($changes);
        $usedElsewhere = VoucherRequestSerial::query()
            ->whereNull('cancelled_at')
            ->whereRelation('request', 'status', '!=', VoucherRequest::STATUS_CANCELLED)
            ->whereIn('serial_number', $changed->flatMap(fn ($c) => $c['added']->values())->all())
            ->pluck('serial_number');
        $kept = $current->whereNotIn('id', $changed->flatMap(fn ($c) => $c['removed']->pluck('id'))->all())->pluck('serial_number');

        $errors = [];
        foreach ($changes as $i => $change) {
            $errors["quotas.{$i}.numbers"] = $this->numbersError($change, $usedElsewhere, $kept);
            $errors["quotas.{$i}.electric_budget"] = $this->budgetError($change);
        }

        $errors = array_filter($errors);

        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }
    }

    /**
     * @param  array<string, mixed>  $change
     */
    private function numbersError(array $change, Collection $usedElsewhere, Collection $kept): ?string
    {
        ['quota' => $quota, 'wanted' => $wanted, 'added' => $added, 'removed' => $removed] = $change;

        $lockedNumbers = $removed->isEmpty()
            ? collect()
            : $quota->heldSerials()
                ->whereIn('voucher_request_serials.serial_number', $removed->pluck('serial_number')->all())
                ->pluck('voucher_request_serials.serial_number');

        if ($lockedNumbers->isNotEmpty()) {
            return "Nomor seri {$this->list($lockedNumbers)} sudah dipakai request, jadi tidak bisa dihapus atau dipindah.";
        }

        if (($used = $added->intersect($usedElsewhere))->isNotEmpty()) {
            return "Nomor seri {$this->list($used)} sudah dipakai request lain.";
        }

        if (($duplicate = $added->intersect($kept))->isNotEmpty()) {
            return "Nomor seri {$this->list($duplicate)} sudah terdaftar di periode ini.";
        }

        // Request Pending lama belum punya nomor; sisakan satu nomor untuk masing-masing.
        if ($removed->isNotEmpty() && $wanted->count() < ($reserved = $quota->reservedSheets())) {
            return "Nomor seri Fisik tidak boleh kurang dari {$reserved}, karena sudah dipesan {$reserved} lembar.";
        }

        return null;
    }

    /**
     * @param  array<string, mixed>  $change
     */
    private function budgetError(array $change): ?string
    {
        ['quota' => $quota, 'budget' => $budget] = $change;

        if (! $quota || $budget >= $quota->electric_budget || $budget >= ($used = $quota->electricUsed())) {
            return null;
        }

        return 'Budget Elektrik tidak boleh kurang dari Rp '.number_format($used, 0, ',', '.').', karena sudah dipakai request.';
    }

    /**
     * @param  array<string, mixed>  $change
     */
    private function apply(VoucherPeriod $period, array $change): void
    {
        ['wanted' => $wanted, 'added' => $added, 'removed' => $removed] = $change;

        $quota = $change['quota'] ?? $period->quotas()->create([
            'department_id' => $change['department_id'],
            'quota' => 0,
            'electric_budget' => 0,
        ]);

        $now = now();
        foreach ($added->chunk(500) as $chunk) {
            VoucherSerial::insert($chunk->map(fn (string $number) => [
                'voucher_period_id' => $period->id,
                'voucher_quota_id' => $quota->id,
                'serial_number' => $number,
                'created_at' => $now,
                'updated_at' => $now,
            ])->values()->all());
        }

        if ($added->isNotEmpty() || $removed->isNotEmpty()) {
            $quota->quota = $wanted->count() + (int) $quota->unnumberedRequests()->sum('quantity');
        }

        $quota->electric_budget = $change['budget'];
        $quota->save();

        if ($quota->quota === 0 && $quota->electric_budget === 0 && ! $quota->requests()->exists()) {
            $quota->delete();
        }
    }

    private function list(Collection $numbers): string
    {
        $more = $numbers->count() - 5;

        return $numbers->take(5)->join(', ').($more > 0 ? " (dan {$more} lainnya)" : '');
    }
}
