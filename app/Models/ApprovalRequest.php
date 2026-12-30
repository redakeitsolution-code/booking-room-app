<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphTo;

/**
 * Nomor request dan status approval satu pengajuan (`approvable`).
 * Diubah hanya lewat ApprovalService.
 */
class ApprovalRequest extends Model
{
    public const TYPE_INTERNAL = 'internal';

    public const TYPE_EXTERNAL = 'external';

    public const TYPE_OVERTIME = 'overtime';

    public const TYPES = [
        self::TYPE_INTERNAL,
        self::TYPE_EXTERNAL,
        self::TYPE_OVERTIME,
    ];

    public const NUMBER_PREFIXES = [
        self::TYPE_INTERNAL => 'INT',
        self::TYPE_EXTERNAL => 'EXT',
        self::TYPE_OVERTIME => 'LBR',
    ];

    /** Urutan approval per jenis; sengaja berbeda sesuai keputusan klien. */
    public const FLOWS = [
        self::TYPE_INTERNAL => [ApprovalStep::ROLE_ADMIN, ApprovalStep::ROLE_HEAD],
        self::TYPE_EXTERNAL => [ApprovalStep::ROLE_HEAD, ApprovalStep::ROLE_ADMIN],
        self::TYPE_OVERTIME => [ApprovalStep::ROLE_ADMIN, ApprovalStep::ROLE_HEAD],
    ];

    public const STATUS_PENDING = 'pending';

    public const STATUS_APPROVED = 'approved';

    public const STATUS_REJECTED = 'rejected';

    public const STATUS_CANCELLED = 'cancelled';

    protected $fillable = [
        'request_number',
        'type',
        'requester_id',
        'department_id',
        'head_user_id',
        'status',
        'finished_at',
    ];

    protected function casts(): array
    {
        return [
            'finished_at' => 'datetime',
        ];
    }

    public function approvable(): MorphTo
    {
        return $this->morphTo();
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requester_id');
    }

    /** Head Department yang dipilih user saat membuat pengajuan. */
    public function head(): BelongsTo
    {
        return $this->belongsTo(User::class, 'head_user_id');
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function steps(): HasMany
    {
        return $this->hasMany(ApprovalStep::class)->orderBy('step_order');
    }

    public function logs(): HasMany
    {
        return $this->hasMany(ApprovalLog::class)->orderBy('id');
    }

    public function isPending(): bool
    {
        return $this->status === self::STATUS_PENDING;
    }

    /** Tahap yang sedang menunggu keputusan; null bila pengajuan sudah berakhir. */
    public function currentStep(): ?ApprovalStep
    {
        return $this->isPending()
            ? $this->steps->firstWhere('status', ApprovalStep::STATUS_PENDING)
            : null;
    }

    /**
     * Boleh menyetujui atau menolak tahap yang sedang berjalan. Head yang dipilih tidak
     * boleh mengambil tahap Admin, supaya dua tahap selalu diputuskan dua orang.
     */
    public function canBeDecidedBy(User $user): bool
    {
        $isHead = (int) $this->head_user_id === (int) $user->id;

        return match ($this->currentStep()?->role) {
            ApprovalStep::ROLE_ADMIN => $user->isAdmin() && ! $isHead,
            ApprovalStep::ROLE_HEAD => $isHead,
            default => false,
        };
    }
}
