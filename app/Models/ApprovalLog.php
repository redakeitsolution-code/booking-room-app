<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use LogicException;

/**
 * Audit trail: hanya ditambah, tidak pernah diubah atau dihapus.
 */
class ApprovalLog extends Model
{
    public const UPDATED_AT = null;

    public const ACTION_SUBMITTED = 'submitted';

    public const ACTION_APPROVED = 'approved';

    public const ACTION_REJECTED = 'rejected';

    public const ACTION_CANCELLED = 'cancelled';

    protected $fillable = [
        'action',
        'role',
        'actor_id',
        'actor_name',
        'note',
    ];

    protected static function booted(): void
    {
        static::updating(fn () => throw new LogicException('Audit trail approval tidak boleh diubah.'));
        static::deleting(fn () => throw new LogicException('Audit trail approval tidak boleh dihapus.'));
    }

    public function approvalRequest(): BelongsTo
    {
        return $this->belongsTo(ApprovalRequest::class);
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }
}
