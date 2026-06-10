<?php

namespace App\Services;

use App\Models\EventBatch;
use App\Models\EventEnrollment;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class EventEnrollmentService
{
    /**
     * Cek apakah user boleh mendaftar ke batch (tanpa menulis ke DB).
     *
     * @param  iterable<int, EventEnrollment>  $activeEnrollments  Pendaftaran aktif user (confirmed), batch.event ter-load jika perlu cross-event.
     * @return array{can_enroll: bool, reason: ?string}
     */
    public function enrollEligibility(
        User $user,
        EventBatch $batch,
        ?EventEnrollment $enrollmentOnBatch,
        iterable $activeEnrollments,
        ?int $confirmedCount = null,
    ): array {
        $event = $batch->relationLoaded('event') ? $batch->event : $batch->event()->first();

        if (! $event->isEnrollmentOpen()) {
            return ['can_enroll' => false, 'reason' => 'Event tidak tersedia untuk pendaftaran.'];
        }

        if (! $user->canEnrollEvents()) {
            return ['can_enroll' => false, 'reason' => 'Anda tidak memiliki izin untuk mendaftar event.'];
        }

        if ($batch->sessionEndsAt()->isPast()) {
            return ['can_enroll' => false, 'reason' => 'Sesi kelas ini sudah lewat.'];
        }

        if ($enrollmentOnBatch && $enrollmentOnBatch->isActive()) {
            return ['can_enroll' => false, 'reason' => null];
        }

        $active = collect($activeEnrollments);

        $otherActiveSameEvent = $active->contains(
            fn (EventEnrollment $e) => $e->event_batch_id !== $batch->id
                && $e->batch->event_id === $batch->event_id
        );

        if ($otherActiveSameEvent && ! $batch->allow_cross_batch_duplicate) {
            return ['can_enroll' => false, 'reason' => 'Anda sudah terdaftar pada batch lain di event ini.'];
        }

        $otherEventActive = $active->contains(
            fn (EventEnrollment $e) => $e->batch->event_id !== $batch->event_id
        );

        if ($otherEventActive && ! $batch->allow_cross_event_enrollment) {
            return ['can_enroll' => false, 'reason' => 'Anda masih terdaftar di event lain.'];
        }

        if (! $batch->isUnlimitedCapacity()) {
            $count = $confirmedCount ?? $batch->confirmedEnrollments()->count();
            if ($count >= (int) $batch->max_participants) {
                return ['can_enroll' => false, 'reason' => 'Kuota kelas ini sudah penuh.'];
            }
        }

        return ['can_enroll' => true, 'reason' => null];
    }

    /**
     * @return array{ok: true, status: string, message: string}|array{ok: false, message: string}
     */
    public function enroll(User $user, EventBatch $batch): array
    {
        return DB::transaction(function () use ($user, $batch) {
            /** @var EventBatch $batch */
            $batch = EventBatch::query()->lockForUpdate()->with('event')->findOrFail($batch->id);

            $existing = EventEnrollment::query()
                ->where('event_batch_id', $batch->id)
                ->where('user_id', $user->id)
                ->first();

            $activeEnrollments = EventEnrollment::query()
                ->where('user_id', $user->id)
                ->active()
                ->with('batch')
                ->get();

            $confirmedCount = $batch->confirmedEnrollments()->count();

            $eligibility = $this->enrollEligibility(
                $user,
                $batch,
                $existing,
                $activeEnrollments,
                $confirmedCount,
            );

            if (! $eligibility['can_enroll']) {
                if ($existing && $existing->isActive()) {
                    return ['ok' => false, 'message' => 'Anda sudah terdaftar di batch ini.'];
                }

                return [
                    'ok' => false,
                    'message' => $eligibility['reason'] ?? 'Tidak dapat mendaftar.',
                ];
            }

            if ($existing) {
                $existing->update(['status' => 'confirmed']);
            } else {
                EventEnrollment::create([
                    'event_batch_id' => $batch->id,
                    'user_id' => $user->id,
                    'status' => 'confirmed',
                ]);
            }

            return [
                'ok' => true,
                'status' => 'confirmed',
                'message' => 'Pendaftaran berhasil dikonfirmasi.',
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

            return ['ok' => true];
        });
    }
}
