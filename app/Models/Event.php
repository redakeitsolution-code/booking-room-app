<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Event extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'description',
        'event_classification_id',
        'publish_start_at',
        'publish_end_at',
    ];

    protected function casts(): array
    {
        return [
            'publish_start_at' => 'datetime',
            'publish_end_at' => 'datetime',
        ];
    }

    public function classification(): BelongsTo
    {
        return $this->belongsTo(EventClassification::class, 'event_classification_id');
    }

    public function batches(): HasMany
    {
        return $this->hasMany(EventBatch::class);
    }

    /** @deprecated Use scopeVisibleToUsers */
    public function scopePublished($query)
    {
        return $this->scopeVisibleToUsers($query);
    }

    public function scopeVisibleToUsers($query)
    {
        return $query->where(function ($q) {
            $q->whereNull('publish_end_at')
                ->orWhere('publish_end_at', '>=', now());
        });
    }

    public function isVisibleToUsers(): bool
    {
        if ($this->publish_end_at && Carbon::now()->gt($this->publish_end_at)) {
            return false;
        }

        return true;
    }

    public function isEnrollmentOpen(): bool
    {
        if (! $this->isVisibleToUsers()) {
            return false;
        }

        if ($this->publish_start_at && Carbon::now()->lt($this->publish_start_at)) {
            return false;
        }

        return true;
    }

    public function displayPhase(): string
    {
        if ($this->publish_end_at && Carbon::now()->gt($this->publish_end_at)) {
            return 'closed';
        }

        if ($this->publish_start_at && Carbon::now()->lt($this->publish_start_at)) {
            return 'waiting';
        }

        return 'open';
    }

    public function earliestBatchDate(): ?Carbon
    {
        $batch = $this->batches()
            ->orderBy('session_date')
            ->orderBy('start_time')
            ->first();

        if (! $batch) {
            return null;
        }

        return Carbon::parse($batch->sessionDateYmd().' '.$batch->start_time);
    }
}
