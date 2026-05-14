<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\EventBatch;
use App\Models\EventEnrollment;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class EventController extends Controller
{
    public function index(): Response
    {
        $events = Event::query()
            ->published()
            ->withCount('batches')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Event $e) => [
                'id' => $e->id,
                'title' => $e->title,
                'description' => $e->description,
                'batches_count' => $e->batches_count,
            ]);

        return Inertia::render('User/Events/Index', [
            'events' => $events,
        ]);
    }

    public function show(Event $event): Response
    {
        if ($event->status !== 'published') {
            abort(404);
        }

        $userId = Auth::id();

        $batchIds = $event->batches()->pluck('id');
        $enrollmentByBatch = EventEnrollment::query()
            ->where('user_id', $userId)
            ->whereIn('event_batch_id', $batchIds)
            ->get()
            ->keyBy('event_batch_id');

        $batches = $event->batches()
            ->orderBy('session_date')
            ->orderBy('start_time')
            ->withCount(['enrollments as confirmed_count' => fn ($q) => $q->where('status', 'confirmed')])
            ->get()
            ->map(function (EventBatch $batch) use ($enrollmentByBatch) {
                $confirmed = (int) $batch->confirmed_count;
                $enrollment = $enrollmentByBatch->get($batch->id);

                return [
                    'id' => $batch->id,
                    'name' => $batch->name,
                    'specialty' => $batch->specialty,
                    'session_date' => $batch->sessionDateYmd(),
                    'start_time' => substr((string) $batch->start_time, 0, 5),
                    'end_time' => substr((string) $batch->end_time, 0, 5),
                    'sessions_count' => $batch->sessions_count,
                    'material' => $batch->material,
                    'max_participants' => $batch->max_participants,
                    'allow_cross_batch_duplicate' => $batch->allow_cross_batch_duplicate,
                    'confirmed_count' => $confirmed,
                    'remaining_slots' => $batch->isUnlimitedCapacity()
                        ? null
                        : max(0, (int) $batch->max_participants - $confirmed),
                    'is_unlimited' => $batch->isUnlimitedCapacity(),
                    'my_enrollment_status' => $enrollment?->status,
                ];
            });

        return Inertia::render('User/Events/Show', [
            'event' => [
                'id' => $event->id,
                'title' => $event->title,
                'description' => $event->description,
                'status' => $event->status,
            ],
            'batches' => $batches,
        ]);
    }

    public function history(): Response
    {
        $userId = Auth::id();

        $rows = EventEnrollment::query()
            ->where('user_id', $userId)
            ->whereIn('status', ['confirmed', 'waitlisted'])
            ->with(['batch.event'])
            ->get();

        $items = $rows->map(function ($enrollment) {
            $batch = $enrollment->batch;
            $event = $batch->event;
            $sessionEnd = $batch->sessionEndsAt();

            return [
                'enrollment_id' => $enrollment->id,
                'status' => $enrollment->status,
                'session_end_at' => $sessionEnd->toIso8601String(),
                'is_past' => $sessionEnd->isPast(),
                'event' => [
                    'id' => $event->id,
                    'title' => $event->title,
                ],
                'batch' => [
                    'id' => $batch->id,
                    'name' => $batch->name,
                    'specialty' => $batch->specialty,
                    'session_date' => $batch->sessionDateYmd(),
                    'start_time' => substr((string) $batch->start_time, 0, 5),
                    'end_time' => substr((string) $batch->end_time, 0, 5),
                    'sessions_count' => $batch->sessions_count,
                    'material' => $batch->material,
                ],
            ];
        });

        $upcoming = $items->filter(fn ($i) => ! $i['is_past'])->sortBy('session_end_at')->values();
        $past = $items->filter(fn ($i) => $i['is_past'])->sortByDesc('session_end_at')->values();

        return Inertia::render('User/Events/History', [
            'upcoming' => $upcoming,
            'past' => $past,
        ]);
    }
}
