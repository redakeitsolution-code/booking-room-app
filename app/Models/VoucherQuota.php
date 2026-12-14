<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Kuota voucher satu departemen di satu periode.
 *
 * "Terpakai" dihitung dari request berstatus selain cancelled
 * (Pending + On Progress + Done), bukan disimpan sebagai kolom,
 * sehingga hanya ada satu sumber kebenaran.
 */
class VoucherQuota extends Model
{
    protected $fillable = [
        'voucher_period_id',
        'department_id',
        'quota',
    ];

    protected function casts(): array
    {
        return [
            'quota' => 'integer',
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

    public function usedRequests(): HasMany
    {
        return $this->requests()->where('status', '!=', VoucherRequest::STATUS_CANCELLED);
    }

    /**
     * Tambahkan `used_count`, `pending_count`, `on_progress_count`, `done_count`.
     */
    public function scopeWithUsage(Builder $query): Builder
    {
        return $query->withCount([
            'requests as used_count' => fn (Builder $q) => $q->where('status', '!=', VoucherRequest::STATUS_CANCELLED),
            'requests as pending_count' => fn (Builder $q) => $q->where('status', VoucherRequest::STATUS_PENDING),
            'requests as on_progress_count' => fn (Builder $q) => $q->where('status', VoucherRequest::STATUS_ON_PROGRESS),
            'requests as done_count' => fn (Builder $q) => $q->where('status', VoucherRequest::STATUS_DONE),
        ]);
    }

    public function usedCount(): int
    {
        return $this->used_count ?? $this->usedRequests()->count();
    }

    public function remaining(): int
    {
        return max(0, $this->quota - $this->usedCount());
    }
}
