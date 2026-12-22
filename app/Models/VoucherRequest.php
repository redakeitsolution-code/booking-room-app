<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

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

    /** Belum selesai: selama masih ada, user belum bisa mengajukan request jenis yang sama ke departemen itu. */
    public const ACTIVE_STATUSES = [
        self::STATUS_PENDING,
        self::STATUS_ON_PROGRESS,
    ];

    /**
     * Voucher kertas: user memilih satu atau beberapa lembar (`quantity`) dari stok
     * nomor seri departemen. Nomornya ada di relasi `serials`.
     */
    public const TYPE_PHYSICAL = 'physical';

    /**
     * Voucher elektrik: nominal (`amount`) diisi user dan memotong budget departemen.
     * Nomor Request-nya digenerate ke kolom `serial_number`.
     */
    public const TYPE_ELECTRIC = 'electric';

    public const TYPES = [
        self::TYPE_PHYSICAL,
        self::TYPE_ELECTRIC,
    ];

    public const TYPE_LABELS = [
        self::TYPE_PHYSICAL => 'Fisik',
        self::TYPE_ELECTRIC => 'Elektrik',
    ];

    protected $fillable = [
        'user_id',
        'voucher_quota_id',
        'type',
        'quantity',
        'amount',
        'usage_date',
        'location_from',
        'location_to',
        'status',
        'serial_number',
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

    protected $attributes = [
        'type' => self::TYPE_PHYSICAL,
    ];

    protected function casts(): array
    {
        return [
            'usage_date' => 'date',
            'validated_at' => 'datetime',
            'completed_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'nominal' => 'integer',
            'quantity' => 'integer',
            'amount' => 'integer',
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

    /** Nomor seri lembar voucher Fisik, urut sesuai pilihan user. */
    public function serials(): HasMany
    {
        return $this->hasMany(VoucherRequestSerial::class)->orderBy('id');
    }

    /**
     * Nomor yang tercetak / dikirim ke user: nomor seri Fisik, atau Nomor Request Elektrik.
     *
     * @return list<string>
     */
    public function voucherNumbers(): array
    {
        if ($this->isElectric()) {
            return $this->serial_number ? [$this->serial_number] : [];
        }

        return $this->serials->pluck('serial_number')->all();
    }

    /** Contoh: "nomor seri SED-001, SED-002" atau "Nomor Request EV-202612-000042". */
    public function voucherNumbersLabel(): string
    {
        return ($this->isElectric() ? 'Nomor Request ' : 'nomor seri ').implode(', ', $this->voucherNumbers());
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

    public function isElectric(): bool
    {
        return $this->type === self::TYPE_ELECTRIC;
    }

    public function isPhysical(): bool
    {
        return $this->type === self::TYPE_PHYSICAL;
    }

    public function typeLabel(): string
    {
        return self::TYPE_LABELS[$this->type] ?? $this->type;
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

    public function scopeOfType(Builder $query, string $type): Builder
    {
        return $query->where('type', $type);
    }

    /**
     * Rentang tanggal voucher (`usage_date`); batas yang kosong diabaikan.
     */
    public function scopeUsageBetween(Builder $query, ?string $from, ?string $to): Builder
    {
        return $query
            ->when($from, fn (Builder $q) => $q->whereDate('usage_date', '>=', $from))
            ->when($to, fn (Builder $q) => $q->whereDate('usage_date', '<=', $to));
    }

    /**
     * Cari nama / Personal Number pemohon, nomor seri Fisik, atau Nomor Request Elektrik.
     */
    public function scopeSearch(Builder $query, string $term): Builder
    {
        $like = '%'.$term.'%';

        return $query->where(fn (Builder $w) => $w
            ->where('serial_number', 'like', $like)
            ->orWhereHas('serials', fn (Builder $s) => $s->where('serial_number', 'like', $like))
            ->orWhereHas('user', fn (Builder $u) => $u->where(fn (Builder $x) => $x
                ->where('name', 'like', $like)
                ->orWhere('personal_number', 'like', $like))));
    }
}
