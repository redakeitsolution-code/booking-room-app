<?php

namespace App\Support;

use App\Models\Setting;

/**
 * Daftar kartu ringkasan di Laporan Voucher dan pilihan Admin kartu mana
 * yang tampil (disimpan di tabel settings). Berlaku untuk semua yang
 * membuka laporan (Admin dan Sub Admin).
 */
class VoucherReportCards
{
    public const SETTING_KEY = 'voucher_report_cards';

    /**
     * key => [label, grup, format, keterangan]. Urutan di sini = urutan tampil.
     * Format: count (angka), rupiah, percent, department.
     */
    public const CATALOG = [
        'physical_quota' => ['Total Kuota Fisik', 'Total', 'count', 'Jumlah lembar voucher fisik yang dibagikan'],
        'electric_budget' => ['Total Budget Elektrik', 'Total', 'rupiah', 'Budget voucher elektrik yang dibagikan'],
        'total_nominal' => ['Total Nominal', 'Total', 'rupiah', 'Jumlah nominal request Done (Fisik + Elektrik)'],

        'request_count' => ['Jumlah Request', 'Jumlah', 'count', 'Pending + On Progress + Done'],
        'physical_used' => ['Fisik Terpakai', 'Jumlah', 'count', 'Lembar fisik yang sudah dipesan'],
        'electric_used' => ['Elektrik Terpakai', 'Jumlah', 'rupiah', 'Jumlah nominal elektrik yang sudah diajukan'],
        'pending' => ['Pending', 'Jumlah', 'count', 'Menunggu validasi'],
        'on_progress' => ['On Progress', 'Jumlah', 'count', 'Sudah divalidasi, belum diselesaikan'],
        'done' => ['Done', 'Jumlah', 'count', 'Form penyelesaian sudah diisi'],
        'cancelled' => ['Cancel', 'Jumlah', 'count', 'Request yang dibatalkan'],

        'physical_remaining' => ['Sisa Kuota Fisik', 'Sisa', 'count', 'Sisa lembar fisik di periode'],
        'electric_remaining' => ['Sisa Budget Elektrik', 'Sisa', 'rupiah', 'Sisa budget elektrik di periode'],

        'physical_usage_rate' => ['Pemakaian Kuota Fisik', 'Analisa', 'percent', 'Persentase kuota fisik yang terpakai'],
        'electric_usage_rate' => ['Pemakaian Budget Elektrik', 'Analisa', 'percent', 'Persentase budget elektrik yang terpakai'],
        'completion_rate' => ['Tingkat Penyelesaian', 'Analisa', 'percent', 'Done dibanding semua request aktif'],
        'avg_nominal' => ['Rata-rata Nominal', 'Analisa', 'rupiah', 'Nominal rata-rata per request Done'],
        'top_department' => ['Departemen Terbanyak', 'Analisa', 'department', 'Departemen dengan request aktif terbanyak'],
    ];

    /** @return list<string> */
    public static function keys(): array
    {
        return array_keys(self::CATALOG);
    }

    /**
     * Kartu yang tampil. Default: semua kartu.
     *
     * @return list<string>
     */
    public static function enabled(): array
    {
        $saved = Setting::getValue(self::SETTING_KEY);

        if (! is_array($saved)) {
            return self::keys();
        }

        // Ikuti urutan katalog dan buang key yang sudah tidak dikenal.
        return array_values(array_filter(self::keys(), fn (string $key) => in_array($key, $saved, true)));
    }

    /**
     * @param  list<string>  $keys
     */
    public static function save(array $keys, ?int $userId): void
    {
        Setting::putValue(self::SETTING_KEY, array_values(array_intersect(self::keys(), $keys)), $userId);
    }

    /**
     * Untuk halaman: [{key, label, group, format, description}].
     *
     * @return list<array{key:string, label:string, group:string, format:string, description:string}>
     */
    public static function catalog(): array
    {
        return array_map(
            fn (string $key, array $card) => [
                'key' => $key,
                'label' => $card[0],
                'group' => $card[1],
                'format' => $card[2],
                'description' => $card[3],
            ],
            array_keys(self::CATALOG),
            self::CATALOG,
        );
    }
}
