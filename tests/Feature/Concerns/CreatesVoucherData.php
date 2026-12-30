<?php

namespace Tests\Feature\Concerns;

use App\Models\Department;
use App\Models\User;
use App\Models\VoucherPeriod;
use App\Models\VoucherQuota;
use App\Models\VoucherRequest;
use App\Models\VoucherSerial;

/**
 * Helper data untuk test modul voucher. Departemen SED, FPD, PPC, FGP, BCS
 * sudah tersedia dari migrasi.
 */
trait CreatesVoucherData
{
    protected function admin(): User
    {
        return User::factory()->create(['role' => 'admin', 'events_access' => 'manage']);
    }

    protected function regularUser(): User
    {
        return User::factory()->create(['role' => 'user', 'events_access' => 'participate']);
    }

    /**
     * @param  list<string>  $departmentCodes
     */
    protected function subAdmin(array $departmentCodes = ['SED']): User
    {
        $user = User::factory()->create(['role' => 'sub_admin', 'events_access' => 'participate']);
        $user->managedDepartments()->sync(Department::whereIn('code', $departmentCodes)->pluck('id'));

        return $user;
    }

    protected function dept(string $code): Department
    {
        return Department::where('code', $code)->firstOrFail();
    }

    /**
     * Periode yang sedang aktif (mulai 3 hari lalu, belum ada periode berikutnya).
     *
     * @param  array<string, int>  $quotas  kode departemen => kuota Fisik (lembar)
     * @param  array<string, int>  $budgets  kode departemen => budget Elektrik (Rupiah)
     */
    protected function activePeriod(array $quotas = ['SED' => 2, 'FPD' => 1], string $name = 'Periode Aktif', array $budgets = []): VoucherPeriod
    {
        return $this->periodStarting(now()->subDays(3)->toDateString(), $quotas, $name, $budgets);
    }

    /**
     * Nomor seri Fisik yang dibuat: `SED-001` ….
     *
     * @param  array<string, int>  $quotas
     * @param  array<string, int>  $budgets
     */
    protected function periodStarting(string $start, array $quotas, string $name = 'Periode', array $budgets = []): VoucherPeriod
    {
        $period = VoucherPeriod::create(['name' => $name, 'start_date' => $start]);

        foreach (array_unique([...array_keys($quotas), ...array_keys($budgets)]) as $code) {
            $quota = $period->quotas()->create([
                'department_id' => $this->dept($code)->id,
                'quota' => $quotas[$code] ?? 0,
                'electric_budget' => $budgets[$code] ?? 0,
            ]);

            $this->addSerials($quota, $this->serials($code, $quotas[$code] ?? 0));
        }

        return $period;
    }

    /**
     * @return list<string> contoh: SED-001, SED-002
     */
    protected function serials(string $prefix, int $count): array
    {
        return $count < 1 ? [] : array_map(fn (int $n) => sprintf('%s-%03d', $prefix, $n), range(1, $count));
    }

    /**
     * @param  list<string>  $numbers
     */
    protected function addSerials(VoucherQuota $quota, array $numbers): void
    {
        foreach ($numbers as $number) {
            VoucherSerial::create([
                'voucher_period_id' => $quota->voucher_period_id,
                'voucher_quota_id' => $quota->id,
                'serial_number' => $number,
            ]);
        }
    }

    /**
     * Satu baris `quotas` untuk form Periode & Kuota.
     *
     * @param  list<string>  $numbers  nomor seri Fisik
     */
    protected function quotaRow(string $code, array $numbers = [], int|string|null $budget = null): array
    {
        return ['department_id' => $this->dept($code)->id, 'numbers' => $numbers, 'electric_budget' => $budget];
    }

    protected function quotaFor(VoucherPeriod $period, string $code): VoucherQuota
    {
        return $period->quotas()->where('department_id', $this->dept($code)->id)->firstOrFail();
    }

    /**
     * Request Fisik 1 lembar dengan nomor seri pertama yang tersedia di departemen itu.
     * `serial_number` di $overrides = singkatan untuk satu lembar dengan nomor itu.
     * `trips` otomatis dibuat sebanyak lembarnya; `usage_date`, `location_from`, dan
     * `location_to` di $overrides berlaku untuk semua perjalanan.
     */
    protected function submitPayload(string $code, array $overrides = []): array
    {
        if (array_key_exists('serial_number', $overrides)) {
            $single = $overrides['serial_number'];
            unset($overrides['serial_number']);
            $overrides['serial_numbers'] ??= $single === null ? null : [$single];
        }

        $serial = VoucherSerial::query()
            ->available()
            ->whereRelation('quota', 'department_id', $this->dept($code)->id)
            ->orderByDesc('voucher_period_id')
            ->orderBy('id')
            ->value('serial_number');

        $trip = [
            'usage_date' => now()->toDateString(),
            'location_from' => 'Kantor Pusat',
            'location_to' => 'Bandara Soekarno-Hatta',
        ];
        $trip = [...$trip, ...array_intersect_key($overrides, $trip)];

        $payload = [
            'type' => VoucherRequest::TYPE_PHYSICAL,
            'department_id' => $this->dept($code)->id,
            'serial_numbers' => [$serial ?? "{$code}-001"],
            ...array_diff_key($overrides, $trip),
        ];

        return ['trips' => array_fill(0, max(1, count($payload['serial_numbers'] ?? [])), $trip), ...$payload];
    }

    protected function electricPayload(string $code, int $amount = 100000, array $overrides = []): array
    {
        return $this->submitPayload($code, ['type' => VoucherRequest::TYPE_ELECTRIC, 'amount' => $amount, 'serial_numbers' => null, ...$overrides]);
    }

    /**
     * Buat request langsung di database (tanpa lewat aturan service). Fisik: nomor seri
     * lewat `serial_numbers` (list) atau `serial_number` (satu lembar). Tanpa nomor,
     * bentuknya sama dengan request lama dari sebelum ada nomor seri.
     */
    protected function makeVoucherRequest(
        User $user,
        VoucherPeriod $period,
        string $code,
        string $status = VoucherRequest::STATUS_PENDING,
        array $attributes = [],
    ): VoucherRequest {
        $physical = ($attributes['type'] ?? VoucherRequest::TYPE_PHYSICAL) === VoucherRequest::TYPE_PHYSICAL;
        $serials = $attributes['serial_numbers'] ?? ($physical && isset($attributes['serial_number']) ? [$attributes['serial_number']] : []);
        unset($attributes['serial_numbers']);

        if ($physical) {
            unset($attributes['serial_number']);
        }

        $request = VoucherRequest::create([
            'user_id' => $user->id,
            'voucher_quota_id' => $this->quotaFor($period, $code)->id,
            'type' => VoucherRequest::TYPE_PHYSICAL,
            'quantity' => max(1, count($serials)),
            'usage_date' => now()->toDateString(),
            'location_from' => 'Kantor Pusat',
            'location_to' => 'Bandara',
            'status' => $status,
            ...$attributes,
        ]);

        foreach ($serials as $number) {
            $request->serials()->create(['serial_number' => $number]);
        }

        return $request;
    }

    protected function makeElectricRequest(
        User $user,
        VoucherPeriod $period,
        string $code,
        int $amount,
        string $status = VoucherRequest::STATUS_PENDING,
        array $attributes = [],
    ): VoucherRequest {
        return $this->makeVoucherRequest($user, $period, $code, $status, [
            'type' => VoucherRequest::TYPE_ELECTRIC,
            'amount' => $amount,
            ...$attributes,
        ]);
    }
}
