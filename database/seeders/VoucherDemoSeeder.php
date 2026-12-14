<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\User;
use App\Models\VoucherPeriod;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Data contoh modul voucher untuk development. Aman dijalankan ulang.
 *
 * - Akun Sub Admin `subadmin@kantor.com` / `password` (Personal Number 10000001)
 *   yang memegang departemen SED dan FPD.
 * - Periode voucher bulan berjalan dengan kuota 10 untuk tiap departemen aktif
 *   (hanya bila belum ada periode yang aktif hari ini).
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
        $end = now()->endOfMonth();

        if (VoucherPeriod::overlapping($start->toDateString(), $end->toDateString())->exists()) {
            return;
        }

        $period = VoucherPeriod::create([
            'name' => $start->locale('id')->translatedFormat('F Y'),
            'start_date' => $start->toDateString(),
            'end_date' => $end->toDateString(),
            'created_by' => User::where('role', 'admin')->value('id'),
        ]);

        foreach (Department::active()->get() as $department) {
            $period->quotas()->create(['department_id' => $department->id, 'quota' => 10]);
        }
    }
}
