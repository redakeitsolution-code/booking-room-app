<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class EventBatch extends Model
{
    use HasFactory;

    protected $fillable = [
        'event_id',
        'name',
        'specialty',
        'session_date',
        'start_time',
        'end_time',
        'sessions_count',
        'material',
        'max_participants',
        'allow_cross_batch_duplicate',
        'allow_cross_event_enrollment',
    ];

    protected function casts(): array
    {
        return [
            'session_date' => 'date',
            'allow_cross_batch_duplicate' => 'boolean',
            'allow_cross_event_enrollment' => 'boolean',
        ];
    }

    /**
     * Tanggal sesi Y-m-d. Selalu lewat Carbon::parse agar tidak memanggil ->format() pada string mentah.
     */
    public function sessionDateYmd(): string
    {
        $raw = $this->getAttributes()['session_date'] ?? null;

        if ($raw !== null && $raw !== '') {
            return Carbon::parse($raw)->format('Y-m-d');
        }

        $v = $this->session_date;
        if ($v === null || $v === '') {
            return Carbon::today()->format('Y-m-d');
        }

        return Carbon::parse($v)->format('Y-m-d');
    }

    /**
     * Normalisasi kolom time ke "H:i:s" (nilai mentah dari DB sering berupa string).
     */
    public static function normalizeTimeToHms(mixed $value): string
    {
        if ($value === null || $value === '') {
            return '00:00:00';
        }

        if ($value instanceof \DateTimeInterface) {
            return Carbon::parse($value)->format('H:i:s');
        }

        $s = trim((string) $value);
        if ($s === '') {
            return '00:00:00';
        }

        if (preg_match('/^\d{2}:\d{2}$/', $s)) {
            return $s.':00';
        }

        return $s;
    }

    /**
     * Momen selesai sesi (tanggal + jam selesai) untuk perbandingan dengan waktu sekarang.
     */
    public function sessionEndsAt(): Carbon
    {
        $rawTime = $this->getAttributes()['end_time'] ?? $this->end_time;

        return Carbon::parse($this->sessionDateYmd().' '.self::normalizeTimeToHms($rawTime));
    }

    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class);
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(EventEnrollment::class);
    }

    public function confirmedEnrollments(): HasMany
    {
        return $this->enrollments()->where('status', 'confirmed');
    }

    public function isUnlimitedCapacity(): bool
    {
        return $this->max_participants === null;
    }

    public function confirmedCount(): int
    {
        return $this->confirmedEnrollments()->count();
    }

    public function remainingSlots(): ?int
    {
        if ($this->isUnlimitedCapacity()) {
            return null;
        }

        return max(0, (int) $this->max_participants - $this->confirmedCount());
    }
}
