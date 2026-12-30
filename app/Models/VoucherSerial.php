<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Satu nomor seri lembar voucher Fisik yang disediakan Admin di Periode & Kuota
 * untuk satu departemen. Voucher Elektrik tidak punya stok nomor; Nomor Request-nya
 * digenerate saat request diajukan.
 *
 * Status terpakai tidak disimpan: nomor terpakai bila ada request yang belum
 * di-Cancel memegang nomor itu (VoucherRequestSerial). Jadi nomor dari request
 * atau lembar yang di-Cancel otomatis tersedia lagi.
 */
class VoucherSerial extends Model
{
    protected $fillable = [
        'voucher_period_id',
        'voucher_quota_id',
        'serial_number',
    ];

    public function quota(): BelongsTo
    {
        return $this->belongsTo(VoucherQuota::class, 'voucher_quota_id');
    }

    /** Nomor seri disimpan tanpa spasi di ujung dan huruf besar. */
    public static function normalize(?string $serial): string
    {
        return mb_strtoupper(trim((string) $serial));
    }

    /** Belum dipakai request mana pun yang masih berlaku (termasuk di periode lain). */
    public function scopeAvailable(Builder $query): Builder
    {
        return $query->whereNotExists(fn ($q) => $q
            ->from('voucher_request_serials as held')
            ->join('voucher_requests as held_request', 'held_request.id', '=', 'held.voucher_request_id')
            ->whereColumn('held.serial_number', 'voucher_serials.serial_number')
            ->whereNull('held.cancelled_at')
            ->where('held_request.status', '!=', VoucherRequest::STATUS_CANCELLED));
    }

    /**
     * Nomor yang masih bisa dipilih, per jatah departemen, urut sesuai yang didaftarkan Admin.
     *
     * @param  list<int>  $quotaIds
     * @return array<int, list<string>> id jatah => nomor seri
     */
    public static function availableByQuota(array $quotaIds): array
    {
        return static::query()
            ->whereIn('voucher_quota_id', $quotaIds)
            ->available()
            ->orderBy('id')
            ->get(['voucher_quota_id', 'serial_number'])
            ->groupBy('voucher_quota_id')
            ->map(fn ($serials) => $serials->pluck('serial_number')->all())
            ->all();
    }
}
