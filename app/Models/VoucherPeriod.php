<?php

namespace App\Models;

use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

/**
 * Periode voucher hanya punya tanggal mulai. Periode aktif sejak tanggal
 * mulai sampai sehari sebelum periode berikutnya dimulai; periode terbaru
 * aktif terus sampai Admin membuat periode baru. Tanggal mulai unik,
 * sehingga paling banyak ada satu periode aktif.
 */
class VoucherPeriod extends Model
{
    protected $fillable = [
        'name',
        'start_date',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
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
     * Periode yang berlaku pada tanggal tertentu (default: hari ini):
     * periode dengan tanggal mulai terakhir yang sudah lewat.
     */
    public static function activeOn(?CarbonInterface $date = null): ?self
    {
        $day = ($date ?? now())->toDateString();

        return static::query()
            ->whereDate('start_date', '<=', $day)
            ->orderByDesc('start_date')
            ->first();
    }

    /**
     * Periode aktif hari ini.
     */
    public static function current(): ?self
    {
        return static::activeOn();
    }

    /**
     * Periode yang mulai setelah periode ini (menentukan tanggal berakhirnya).
     */
    public function next(): ?self
    {
        return static::query()
            ->whereDate('start_date', '>', $this->start_date->toDateString())
            ->orderBy('start_date')
            ->first();
    }

    /**
     * Tanggal terakhir periode ini berlaku: sehari sebelum periode berikutnya,
     * atau null bila belum ada periode berikutnya (masih berjalan).
     */
    public function endDate(): ?Carbon
    {
        return $this->next()?->start_date->copy()->subDay();
    }

    /**
     * Tanggal berakhir semua periode sekaligus (tanpa query per periode).
     *
     * @return array<int, string|null> id periode => Y-m-d, atau null bila masih berjalan
     */
    public static function endDateMap(): array
    {
        $periods = static::query()->orderBy('start_date')->get(['id', 'start_date']);
        $map = [];

        foreach ($periods as $i => $period) {
            $next = $periods[$i + 1] ?? null;
            $map[$period->id] = $next ? $next->start_date->copy()->subDay()->toDateString() : null;
        }

        return $map;
    }

    /**
     * active | upcoming | ended (berdasarkan tanggal hari ini).
     */
    public function phase(?int $currentId = null): string
    {
        if ($this->start_date->gt(now()->startOfDay())) {
            return 'upcoming';
        }

        $currentId ??= static::current()?->id;

        return (int) $currentId === (int) $this->id ? 'active' : 'ended';
    }
}
