<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Jatah voucher satu departemen di satu periode:
 * - `quota`: jumlah lembar voucher Fisik, dihitung dari stok nomor seri
 *   (`serials`) oleh VoucherStockService,
 * - `electric_budget`: budget voucher Elektrik (Rupiah), diisi Admin.
 *
 * "Terpakai" dihitung dari request berstatus selain cancelled
 * (Pending + On Progress + Done), bukan disimpan sebagai kolom,
 * sehingga hanya ada satu sumber kebenaran:
 * - Fisik: jumlah request Fisik,
 * - Elektrik: jumlah pecahan request Elektrik.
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

    /**
     * Request Fisik yang memegang satu nomor dari stok: sudah punya nomor, atau
     * request lama yang masih Pending (nomornya baru dipilih saat validasi).
     */
    public function reservingRequests(): HasMany
    {
        return $this->usedRequests(VoucherRequest::TYPE_PHYSICAL)
            ->where(fn (Builder $q) => $q->where('status', VoucherRequest::STATUS_PENDING)->orWhereNotNull('serial_number'));
    }

    /** Request Fisik lama yang sudah divalidasi sebelum ada nomor seri. */
    public function unnumberedRequests(): HasMany
    {
        return $this->usedRequests(VoucherRequest::TYPE_PHYSICAL)
            ->where('status', '!=', VoucherRequest::STATUS_PENDING)
            ->whereNull('serial_number');
    }

    /**
     * Tambahkan hitungan pemakaian:
     * - Fisik: `used_count`, `pending_count`, `on_progress_count`, `done_count`,
     * - Elektrik: `electric_count`, `electric_used` (Rupiah).
     */
    public function scopeWithUsage(Builder $query): Builder
    {
        $physical = fn (Builder $q) => $q->where('type', VoucherRequest::TYPE_PHYSICAL);
        $electricUsed = fn (Builder $q) => $q->where('type', VoucherRequest::TYPE_ELECTRIC)->where('status', '!=', VoucherRequest::STATUS_CANCELLED);

        return $query
            ->withCount([
                'requests as used_count' => fn (Builder $q) => $physical($q)->where('status', '!=', VoucherRequest::STATUS_CANCELLED),
                'requests as pending_count' => fn (Builder $q) => $physical($q)->where('status', VoucherRequest::STATUS_PENDING),
                'requests as on_progress_count' => fn (Builder $q) => $physical($q)->where('status', VoucherRequest::STATUS_ON_PROGRESS),
                'requests as done_count' => fn (Builder $q) => $physical($q)->where('status', VoucherRequest::STATUS_DONE),
                'requests as electric_count' => $electricUsed,
            ])
            ->withSum(['requests as electric_used' => $electricUsed], 'denomination');
    }

    public function usedCount(): int
    {
        return (int) ($this->used_count ?? $this->usedRequests(VoucherRequest::TYPE_PHYSICAL)->count());
    }

    public function remaining(): int
    {
        return max(0, $this->quota - $this->usedCount());
    }

    public function electricUsed(): int
    {
        return (int) ($this->electric_used ?? $this->usedRequests(VoucherRequest::TYPE_ELECTRIC)->sum('denomination'));
    }

    public function electricRemaining(): int
    {
        return max(0, $this->electric_budget - $this->electricUsed());
    }
}
