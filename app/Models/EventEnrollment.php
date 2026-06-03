<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EventEnrollment extends Model
{
    use HasFactory;

    protected $fillable = [
        'event_batch_id',
        'user_id',
        'status',
    ];

    public function batch(): BelongsTo
    {
        return $this->belongsTo(EventBatch::class, 'event_batch_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'confirmed');
    }

    public function isActive(): bool
    {
        return $this->status === 'confirmed';
    }
}
