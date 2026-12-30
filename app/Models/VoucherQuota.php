<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

/**
 * Jatah voucher satu departemen di satu periode:
 * - `quota`: jumlah lembar voucher Fisik, dihitung dari stok nomor seri
 *   (`serials`) oleh VoucherStockService,
 * - `electric_budget`: budget voucher Elektrik (Rupiah), diisi Admin.
 *
 * "Terpakai" dihitung dari request berstatus selain cancelled
 * (Pending + On Progress + Done), bukan disimpan sebagai kolom,
 * sehingga hanya ada satu sumber kebenaran:
 * - Fisik: jumlah lembar (`quantity`) request Fisik,
 * - Elektrik: jumlah nominal (`amount`) request Elektrik.
 */
class VoucherQuota extends Model
{
    protected $fillable = [
        'voucher_period_id',
        'department_id',
        'quota',
        'electric_budget',
    ];

    protected function casts(): array
    {
        return [
            'quota' => 'integer',
            'electric_budget' => 'integer',
        ];
    }

    public function period(): BelongsTo
    {
        return $this->belongsTo(VoucherPeriod::class, 'voucher_period_id');
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function requests(): HasMany
    {
        return $this->hasMany(VoucherRequest::class);
    }

    /** Nomor seri voucher Fisik yang disediakan Admin untuk departemen ini. */
    public function serials(): HasMany
    {
        return $this->hasMany(VoucherSerial::class);
    }

    public function usedRequests(?string $type = null): HasMany
    {
        return $this->requests()
            ->where('status', '!=', VoucherRequest::STATUS_CANCELLED)
            ->when($type, fn (Builder $q) => $q->where('type', $type));
    }

    /** Nomor seri yang sedang dipegang request, tanpa request dan lembar yang di-Cancel. */
    public function heldSerials(): HasManyThrough
    {
        return $this->hasManyThrough(VoucherRequestSerial::class, VoucherRequest::class)
            ->whereNull('voucher_request_serials.cancelled_at')
            ->where('voucher_requests.status', '!=', VoucherRequest::STATUS_CANCELLED);
    }

    /** Request Fisik lama yang sudah divalidasi sebelum ada nomor seri (masing-masing 1 lembar). */
    public function unnumberedRequests(): HasMany
    {
        return $this->usedRequests(VoucherRequest::TYPE_PHYSICAL)
            ->where('status', '!=', VoucherRequest::STATUS_PENDING)
            ->doesntHave('serials');
    }

    /**
     * Lembar yang sudah memegang nomor dari stok: nomor milik request yang belum di-Cancel,
     * ditambah request Fisik lama yang masih Pending tanpa nomor (nomornya dipilih saat validasi).
     */
    public function reservedSheets(): int
    {
        return $this->heldSerials()->count() + (int) $this->usedRequests(VoucherRequest::TYPE_PHYSICAL)
            ->where('status', VoucherRequest::STATUS_PENDING)
            ->doesntHave('serials')
            ->sum('quantity');
    }

    /**
     * Tambahkan hitungan pemakaian:
     * - Fisik (lembar): `used_count`, `pending_count`, `on_progress_count`, `done_count`,
     * - Elektrik: `electric_count` (request), `electric_used` (Rupiah).
     */
    public function scopeWithUsage(Builder $query): Builder
    {
        $physical = fn (string $status, string $operator = '=') => fn (Builder $q) => $q
            ->where('type', VoucherRequest::TYPE_PHYSICAL)
            ->where('status', $operator, $status);
        $electricUsed = fn (Builder $q) => $q->where('type', VoucherRequest::TYPE_ELECTRIC)->where('status', '!=', VoucherRequest::STATUS_CANCELLED);

        return $query
            ->withSum(['requests as used_count' => $physical(VoucherRequest::STATUS_CANCELLED, '!=')], 'quantity')
            ->withSum(['requests as pending_count' => $physical(VoucherRequest::STATUS_PENDING)], 'quantity')
            ->withSum(['requests as on_progress_count' => $physical(VoucherRequest::STATUS_ON_PROGRESS)], 'quantity')
            ->withSum(['requests as done_count' => $physical(VoucherRequest::STATUS_DONE)], 'quantity')
            ->withCount(['requests as electric_count' => $electricUsed])
            ->withSum(['requests as electric_used' => $electricUsed], 'amount');
    }

    /** Lembar Fisik yang terpakai (Pending + On Progress + Done). */
    public function usedCount(): int
    {
        return array_key_exists('used_count', $this->attributes)
            ? (int) $this->used_count
            : (int) $this->usedRequests(VoucherRequest::TYPE_PHYSICAL)->sum('quantity');
    }

    public function remaining(): int
    {
        return max(0, $this->quota - $this->usedCount());
    }

    public function electricUsed(): int
    {
        return array_key_exists('electric_used', $this->attributes)
            ? (int) $this->electric_used
            : (int) $this->usedRequests(VoucherRequest::TYPE_ELECTRIC)->sum('amount');
    }

    public function electricRemaining(): int
    {
        return max(0, $this->electric_budget - $this->electricUsed());
    }
}
