<?php

namespace Tests\Feature\Concerns;

use App\Models\Department;
use App\Models\User;
use App\Models\VoucherPeriod;
use App\Models\VoucherQuota;
use App\Models\VoucherRequest;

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
     * Periode yang mencakup hari ini.
     *
     * @param  array<string, int>  $quotas  kode departemen => kuota
     */
    protected function activePeriod(array $quotas = ['SED' => 2, 'FPD' => 1], string $name = 'Periode Aktif'): VoucherPeriod
    {
        return $this->periodBetween(now()->subDays(3)->toDateString(), now()->addDays(3)->toDateString(), $quotas, $name);
    }

    /**
     * @param  array<string, int>  $quotas
     */
    protected function periodBetween(string $start, string $end, array $quotas, string $name = 'Periode'): VoucherPeriod
    {
        $period = VoucherPeriod::create(['name' => $name, 'start_date' => $start, 'end_date' => $end]);

        foreach ($quotas as $code => $quota) {
            $period->quotas()->create(['department_id' => $this->dept($code)->id, 'quota' => $quota]);
        }

        return $period;
    }

    protected function quotaFor(VoucherPeriod $period, string $code): VoucherQuota
    {
        return $period->quotas()->where('department_id', $this->dept($code)->id)->firstOrFail();
    }

    protected function submitPayload(string $code, array $overrides = []): array
    {
        return [
            'department_id' => $this->dept($code)->id,
            'date_from' => now()->toDateString(),
            'date_to' => now()->addDay()->toDateString(),
            'location_from' => 'Kantor Pusat',
            'location_to' => 'Bandara Soekarno-Hatta',
            ...$overrides,
        ];
    }

    /**
     * Buat request langsung di database (tanpa lewat aturan service).
     */
    protected function makeVoucherRequest(User $user, VoucherPeriod $period, string $code, string $status = VoucherRequest::STATUS_PENDING): VoucherRequest
    {
        return VoucherRequest::create([
            'user_id' => $user->id,
            'voucher_quota_id' => $this->quotaFor($period, $code)->id,
            'date_from' => now()->toDateString(),
            'date_to' => now()->addDay()->toDateString(),
            'location_from' => 'Kantor Pusat',
            'location_to' => 'Bandara',
            'status' => $status,
        ]);
    }
}
