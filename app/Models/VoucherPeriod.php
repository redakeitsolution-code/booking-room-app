<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class VoucherPeriod extends Model
{
    protected $fillable = [
        'name',
        'start_date',
        'end_date',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'end_date' => 'date',
        ];
    }

    public function quotas(): HasMany
    {
        return $this->hasMany(VoucherQuota::class);
    }

    public function requests(): HasManyThrough
    {
        return $this->hasManyThrough(VoucherRequest::class, VoucherQuota::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Periode yang mencakup tanggal tertentu (default: hari ini).
     */
    public function scopeActiveOn(Builder $query, ?CarbonInterface $date = null): Builder
    {
        $day = ($date ?? now())->toDateString();

        return $query->whereDate('start_date', '<=', $day)->whereDate('end_date', '>=', $day);
    }

    /**
     * Periode aktif hari ini. Periode tidak boleh tumpang tindih,
     * jadi paling banyak ada satu.
     */
    public static function current(): ?self
    {
        return static::query()->activeOn()->first();
    }

    /**
     * Periode lain yang tanggalnya bertabrakan dengan rentang ini.
     */
    public static function overlapping(string $startDate, string $endDate, ?int $exceptId = null): Builder
    {
        return static::query()
            ->whereDate('start_date', '<=', $endDate)
            ->whereDate('end_date', '>=', $startDate)
            ->when($exceptId, fn (Builder $q) => $q->whereKeyNot($exceptId));
    }

    /**
     * active | upcoming | ended (berdasarkan tanggal hari ini).
     */
    public function phase(): string
    {
        $today = now()->startOfDay();

        if ($this->start_date->gt($today)) {
            return 'upcoming';
        }

        return $this->end_date->lt($today) ? 'ended' : 'active';
    }
}
