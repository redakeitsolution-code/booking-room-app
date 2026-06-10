<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EventBatch;
use Inertia\Inertia;
use Inertia\Response;

class EventCalendarController extends Controller
{
    public function index(): Response
    {
        $batchItems = EventBatch::query()
            ->with(['event.classification'])
            ->withCount(['enrollments as confirmed_count' => fn ($q) => $q->where('status', 'confirmed')])
            ->orderBy('session_date')
            ->orderBy('start_time')
            ->get()
            ->map(function (EventBatch $b) {
                $ev = $b->event;

                return [
                    'kind' => 'event',
                    'calendar_key' => 'batch-'.$b->id,
                    'batch_id' => $b->id,
                    'event_id' => $ev->id,
                    'enrollment_id' => null,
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
                    'confirmed_count' => (int) $b->confirmed_count,
                    'max_participants' => $b->max_participants,
                    'is_unlimited' => $b->max_participants === null,
                    'phase' => $ev->displayPhase(),
                    'phase' => $ev->displayPhase(),
                ];
            })
            ->values()
            ->all();

        return Inertia::render('Admin/Events/Calendar', [
            'calendarItems' => $batchItems,
        ]);
    }
}
