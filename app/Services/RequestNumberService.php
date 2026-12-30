<?php

namespace App\Services;

use App\Models\ApprovalRequest;
use App\Models\Department;
use Illuminate\Support\Facades\DB;

/**
 * Nomor request, contoh `INT/SED/2026/12/0001`. Urutannya terpisah per jenis dan
 * departemen, dan mulai lagi dari 0001 tiap bulan.
 */
class RequestNumberService
{
    /**
     * Panggil di dalam transaksi yang menyimpan pengajuannya: baris penghitung terkunci
     * sampai transaksi selesai, dan nomornya kembali bila penyimpanan gagal.
     */
    public function next(string $type, Department $department): string
    {
        return DB::transaction(function () use ($type, $department) {
            $now = now();
            $key = [
                'type' => $type,
                'department_id' => $department->id,
                'year' => $now->year,
                'month' => $now->month,
            ];

            // Satu perintah tambah-atau-naikkan langsung mengunci barisnya. Cara insert lalu
            // lockForUpdate membuat submit bersamaan saling deadlock di MySQL.
            DB::table('request_number_sequences')->upsert(
                [...$key, 'last_number' => 1],
                array_keys($key),
                ['last_number' => DB::raw('request_number_sequences.last_number + 1')],
            );

            $number = DB::table('request_number_sequences')->where($key)->value('last_number');

            return sprintf('%s/%s/%s/%04d', ApprovalRequest::NUMBER_PREFIXES[$type], $department->code, $now->format('Y/m'), $number);
        });
    }
}
