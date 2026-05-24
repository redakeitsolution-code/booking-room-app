<?php

namespace App\Services;

use App\Models\EventBatch;
use App\Models\EventEnrollment;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class EventEnrollmentService
{
    /**
     * @return array{ok: true, status: string, message: string}|array{ok: false, message: string}
     */
    public function enroll(User $user, EventBatch $batch): array
    {
        return DB::transaction(function () use ($user, $batch) {
            /** @var EventBatch $batch */
            $batch = EventBatch::query()->lockForUpdate()->with('event')->findOrFail($batch->id);

            if (! $batch->event->isEnrollmentOpen()) {
                return ['ok' => false, 'message' => 'Event tidak tersedia untuk pendaftaran.'];
            }

            if (! $user->canEnrollEvents()) {
                return ['ok' => false, 'message' => 'Anda tidak memiliki izin untuk mendaftar event.'];
            }

            $sessionEnd = $batch->sessionEndsAt();
            if ($sessionEnd->isPast()) {
                return ['ok' => false, 'message' => 'Sesi kelas ini sudah lewat.'];
            }

            $existing = EventEnrollment::query()
                ->where('event_batch_id', $batch->id)
                ->where('user_id', $user->id)
                ->first();

            if ($existing && $existing->isActive()) {
                return ['ok' => false, 'message' => 'Anda sudah terdaftar di batch ini.'];
            }

            $otherActiveSameEvent = EventEnrollment::query()
                ->where('user_id', $user->id)
                ->where('event_batch_id', '!=', $batch->id)
                ->active()
                ->whereHas('batch', fn ($q) => $q->where('event_id', $batch->event_id))
                ->exists();

            if ($otherActiveSameEvent && ! $batch->allow_cross_batch_duplicate) {
                return ['ok' => false, 'message' => 'Anda sudah terdaftar pada batch lain di event ini.'];
            }

            $otherEventActive = EventEnrollment::query()
                ->where('user_id', $user->id)
                ->active()
                ->whereHas('batch', fn ($q) => $q->where('event_id', '!=', $batch->event_id))
                ->exists();

            if ($otherEventActive && ! $batch->allow_cross_event_enrollment) {
                return ['ok' => false, 'message' => 'Anda masih terdaftar di event lain.'];
            }

            $confirmedCount = $batch->confirmedEnrollments()->count();
            $hasCapacity = $batch->isUnlimitedCapacity() || $confirmedCount < (int) $batch->max_participants;
            $newStatus = $hasCapacity ? 'confirmed' : 'waitlisted';

            if ($existing) {
                $existing->update(['status' => $newStatus]);
            } else {
                EventEnrollment::create([
                    'event_batch_id' => $batch->id,
                    'user_id' => $user->id,
                    'status' => $newStatus,
                ]);
            }

            return [
                'ok' => true,
                'status' => $newStatus,
                'message' => $newStatus === 'confirmed'
                    ? 'Pendaftaran berhasil dikonfirmasi.'
                    : 'Kuota penuh. Anda masuk daftar tunggu.',
            ];
        });
    }

    /**
     * @return array{ok: true}|array{ok: false, message: string}
     */
    public function cancel(User $user, EventBatch $batch): array
    {
        return DB::transaction(function () use ($user, $batch) {
            EventBatch::query()->lockForUpdate()->findOrFail($batch->id);

            $enrollment = EventEnrollment::query()
                ->where('event_batch_id', $batch->id)
                ->where('user_id', $user->id)
                ->first();

            if (! $enrollment || ! $enrollment->isActive()) {
                return ['ok' => false, 'message' => 'Tidak ada pendaftaran aktif untuk dibatalkan.'];
            }

            $enrollment->update(['status' => 'cancelled']);

            $this->promoteWaitlist($batch);

            return ['ok' => true];
        });
    }

    public function promoteWaitlistForBatch(EventBatch $batch): void
    {
        DB::transaction(function () use ($batch) {
            EventBatch::query()->lockForUpdate()->findOrFail($batch->id);
            $this->promoteWaitlist($batch);
        });
    }

    protected function promoteWaitlist(EventBatch $batch): void
    {
        if ($batch->isUnlimitedCapacity()) {
            return;
        }

        $limit = (int) $batch->max_participants;
        $confirmed = $batch->confirmedEnrollments()->count();
        $slots = $limit - $confirmed;
        if ($slots <= 0) {
            return;
        }

        $waitlisted = EventEnrollment::query()
            ->where('event_batch_id', $batch->id)
            ->where('status', 'waitlisted')
            ->orderBy('id')
            ->limit($slots)
            ->get();

        foreach ($waitlisted as $row) {
            $row->update(['status' => 'confirmed']);
        }
    }
}
