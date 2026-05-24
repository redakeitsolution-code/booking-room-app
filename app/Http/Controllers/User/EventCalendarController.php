<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\EventBatch;
use App\Models\EventEnrollment;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class EventCalendarController extends Controller
{
    public function index(): Response
    {
        $userId = Auth::id();

        $eventItems = EventEnrollment::query()
            ->where('user_id', $userId)
            ->whereIn('status', ['confirmed', 'waitlisted'])
            ->with(['batch.event.classification'])
            ->get()
            ->filter(fn (EventEnrollment $e) => $e->batch->event->isVisibleToUsers())
            ->map(function (EventEnrollment $e) {
                $b = $e->batch;
                $ev = $b->event;

                return [
                    'kind' => 'event',
                    'calendar_key' => 'e-'.$e->id,
                    'batch_id' => $b->id,
                    'event_id' => $ev->id,
                    'enrollment_id' => $e->id,
                    'date' => $b->sessionDateYmd(),
                    'start_time' => substr((string) $b->start_time, 0, 5),
                    'end_time' => substr((string) $b->end_time, 0, 5),
                    'title' => $b->name,
                    'subtitle' => $ev->title,
                    'enrollment_status' => $e->status,
                    'material' => $b->material,
                    'specialty' => $b->specialty,
                    'classification' => $ev->classification?->name,
                    'sessions_count' => $b->sessions_count,
                ];
            })
            ->values()
            ->all();

        $visibleBatches = EventBatch::query()
            ->with(['event.classification'])
            ->whereHas('event', fn ($q) => $q->visibleToUsers())
            ->orderBy('session_date')
            ->orderBy('start_time')
            ->get()
            ->filter(fn (EventBatch $b) => ! $b->sessionEndsAt()->isPast())
            ->map(function (EventBatch $b) {
                $ev = $b->event;

                return [
                    'kind' => 'event',
                    'calendar_key' => 'batch-'.$b->id,
                    'batch_id' => $b->id,
                    'event_id' => $ev->id,
                    'date' => $b->sessionDateYmd(),
                    'start_time' => substr((string) $b->start_time, 0, 5),
                    'end_time' => substr((string) $b->end_time, 0, 5),
                    'title' => $b->name,
                    'subtitle' => $ev->title,
                    'enrollment_status' => null,
                    'material' => $b->material,
                    'specialty' => $b->specialty,
                    'classification' => $ev->classification?->name,
                    'sessions_count' => $b->sessions_count,
                    'phase' => $ev->displayPhase(),
                ];
            })
            ->values()
            ->all();

        $enrolledKeys = collect($eventItems)->pluck('calendar_key')->all();
        $availableItems = collect($visibleBatches)
            ->reject(fn ($item) => collect($eventItems)->contains(fn ($e) => $e['batch_id'] === $item['batch_id']))
            ->values()
            ->all();

        $calendarItems = array_merge($eventItems, $availableItems);

        return Inertia::render('User/Events/Calendar', [
            'calendarItems' => $calendarItems,
            'canEnroll' => Auth::user()?->canEnrollEvents() ?? false,
        ]);
    }
}
