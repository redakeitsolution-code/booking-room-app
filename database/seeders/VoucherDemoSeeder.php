<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\User;
use App\Models\VoucherPeriod;
use App\Services\VoucherStockService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Data contoh modul voucher untuk development. Aman dijalankan ulang.
 *
 * - Akun Sub Admin `subadmin@kantor.com` / `password` (Personal Number 10000001)
 *   yang memegang departemen SED dan FPD.
 * - Periode voucher mulai awal bulan berjalan. Tiap departemen aktif mendapat 10
 *   nomor seri Fisik (SED-001 …) dan budget Elektrik Rp 3.000.000. Hanya bila
 *   belum ada periode yang aktif hari ini.
 */
class VoucherDemoSeeder extends Seeder
{
    public function run(): void
    {
        $subAdmin = User::firstOrCreate(
            ['email' => 'subadmin@kantor.com'],
            [
                'name' => 'Sari Sub Admin',
                'personal_number' => '10000001',
                'password' => Hash::make('password'),
                'role' => 'sub_admin',
                'events_access' => 'participate',
            ],
        );

        $subAdmin->managedDepartments()->syncWithoutDetaching(
            Department::whereIn('code', ['SED', 'FPD'])->pluck('id')->all()
        );

        if (VoucherPeriod::current()) {
            return;
        }

        $start = now()->startOfMonth();

        if (VoucherPeriod::whereDate('start_date', $start->toDateString())->exists()) {
            return;
        }

        $period = VoucherPeriod::create([
            'name' => $start->locale('id')->translatedFormat('F Y'),
            'start_date' => $start->toDateString(),
            'created_by' => User::where('role', 'admin')->value('id'),
        ]);

        app(VoucherStockService::class)->sync($period, Department::active()->get()->map(fn (Department $d) => [
            'department_id' => $d->id,
            'numbers' => array_map(fn (int $n) => sprintf('%s-%03d', $d->code, $n), range(1, 10)),
            'electric_budget' => 3_000_000,
        ])->all());
    }
}
