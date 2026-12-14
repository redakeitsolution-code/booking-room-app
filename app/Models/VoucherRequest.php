<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VoucherRequest extends Model
{
    public const STATUS_PENDING = 'pending';

    public const STATUS_ON_PROGRESS = 'on_progress';

    public const STATUS_DONE = 'done';

    public const STATUS_CANCELLED = 'cancelled';

    public const STATUSES = [
        self::STATUS_PENDING,
        self::STATUS_ON_PROGRESS,
        self::STATUS_DONE,
        self::STATUS_CANCELLED,
    ];

    public const STATUS_LABELS = [
        self::STATUS_PENDING => 'Pending',
        self::STATUS_ON_PROGRESS => 'On Progress',
        self::STATUS_DONE => 'Done',
        self::STATUS_CANCELLED => 'Cancel',
    ];

    protected $fillable = [
        'user_id',
        'voucher_quota_id',
        'date_from',
        'date_to',
        'location_from',
        'location_to',
        'status',
        'validated_by',
        'validated_at',
        'nominal',
        'hull_number',
        'driver_name',
        'photo_path',
        'completed_by',
        'completed_at',
        'cancelled_by',
        'cancelled_at',
        'cancel_reason',
    ];

    protected function casts(): array
    {
        return [
            'date_from' => 'date',
            'date_to' => 'date',
            'validated_at' => 'datetime',
            'completed_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'nominal' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function quota(): BelongsTo
    {
        return $this->belongsTo(VoucherQuota::class, 'voucher_quota_id');
    }

    public function validator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'validated_by');
    }

    public function completer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'completed_by');
    }

    public function canceller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }

    public function departmentId(): int
    {
        return (int) $this->quota->department_id;
    }

    public function isPending(): bool
    {
        return $this->status === self::STATUS_PENDING;
    }

    public function isOnProgress(): bool
    {
        return $this->status === self::STATUS_ON_PROGRESS;
    }

    /**
     * Batasi ke departemen yang boleh dikelola user (Admin: semua).
     */
    public function scopeManageableBy(Builder $query, User $user): Builder
    {
        if ($user->isAdmin()) {
            return $query;
        }

        return $query->whereHas('quota', fn (Builder $q) => $q->whereIn('department_id', $user->managedDepartmentIds()));
    }

    public function scopeInPeriod(Builder $query, int $periodId): Builder
    {
        return $query->whereHas('quota', fn (Builder $q) => $q->where('voucher_period_id', $periodId));
    }

    public function scopeInDepartment(Builder $query, int $departmentId): Builder
    {
        return $query->whereHas('quota', fn (Builder $q) => $q->where('department_id', $departmentId));
    }
}
