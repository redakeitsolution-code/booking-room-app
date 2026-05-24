<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreEventRequest;
use App\Http\Requests\Admin\UpdateEventRequest;
use App\Models\Event;
use App\Models\EventBatch;
use App\Models\EventClassification;
use App\Models\EventEnrollment;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class EventController extends Controller
{
    public function index(): Response
    {
        $events = Event::query()
            ->with('classification')
            ->withCount('batches')
            ->orderByDesc('created_at')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Event $e) => $this->serializeEventSummary($e));

        return Inertia::render('Admin/Events/Index', [
            'events' => $events,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Events/Create', [
            'classifications' => $this->classificationOptions(),
        ]);
    }

    public function store(StoreEventRequest $request): RedirectResponse
    {
        Event::create($request->validated());

        return redirect()->route('admin.events.index')->with('success', 'Event berhasil dibuat.');
    }

    public function edit(Event $event, Request $request): Response
    {
        $batches = $event->batches()
            ->orderBy('session_date')
            ->orderBy('start_time')
            ->withCount(['enrollments as confirmed_count' => fn ($q) => $q->where('status', 'confirmed')])
            ->paginate(15, ['*'], 'batch_page')
            ->withQueryString()
            ->through(fn (EventBatch $b) => $this->serializeBatch($b));

        return Inertia::render('Admin/Events/Edit', [
            'event' => $this->serializeEvent($event),
            'batches' => $batches,
            'classifications' => $this->classificationOptions(),
        ]);
    }

    public function update(UpdateEventRequest $request, Event $event): RedirectResponse
    {
        $event->update($request->validated());

        return redirect()->route('admin.events.edit', $event)->with('success', 'Event diperbarui.');
    }

    public function destroy(Event $event): RedirectResponse
    {
        $event->delete();

        return redirect()->route('admin.events.index')->with('success', 'Event dihapus.');
    }

    public function participants(Event $event, Request $request): Response
    {
        $tab = $request->query('tab', 'upcoming');
        if (! in_array($tab, ['upcoming', 'past'], true)) {
            $tab = 'upcoming';
        }

        $now = Carbon::now();

        $batchIds = $event->batches()
            ->get()
            ->filter(function (EventBatch $batch) use ($now, $tab) {
                $isPast = $batch->sessionEndsAt()->lt($now);

                return $tab === 'past' ? $isPast : ! $isPast;
            })
            ->pluck('id');

        $enrollments = EventEnrollment::query()
            ->whereIn('event_batch_id', $batchIds)
            ->whereIn('status', ['confirmed', 'waitlisted'])
            ->with([
                'user',
                'batch' => fn ($q) => $q->withCount([
                    'enrollments as confirmed_count' => fn ($eq) => $eq->where('status', 'confirmed'),
                ]),
            ])
            ->join('event_batches', 'event_enrollments.event_batch_id', '=', 'event_batches.id')
            ->orderBy('event_batches.session_date')
            ->orderBy('event_batches.start_time')
            ->select('event_enrollments.*')
            ->paginate(15)
            ->withQueryString()
            ->through(function (EventEnrollment $enrollment) {
                $batch = $enrollment->batch;

                return [
                    'id' => $enrollment->id,
                    'status' => $enrollment->status,
                    'user' => [
                        'id' => $enrollment->user->id,
                        'name' => $enrollment->user->name,
                        'email' => $enrollment->user->email,
                        'personal_number' => $enrollment->user->personal_number ?? null,
                    ],
                    'batch' => $this->serializeBatch($batch),
                ];
            });

        return Inertia::render('Admin/Events/Participants', [
            'event' => $this->serializeEventSummary($event),
            'tab' => $tab,
            'enrollments' => $enrollments,
        ]);
    }

    protected function classificationOptions(): array
    {
        return EventClassification::query()
            ->active()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (EventClassification $c) => ['id' => $c->id, 'name' => $c->name])
            ->all();
    }

    protected function formatTime(mixed $t): string
    {
        if ($t instanceof Carbon) {
            return $t->format('H:i:s');
        }

        return strlen((string) $t) === 5 ? (string) $t.':00' : (string) $t;
    }

    protected function serializeEventSummary(Event $event): array
    {
        return [
            'id' => $event->id,
            'title' => $event->title,
            'description' => $event->description,
            'phase' => $event->displayPhase(),
            'event_classification_id' => $event->event_classification_id,
            'classification' => $event->classification ? [
                'id' => $event->classification->id,
                'name' => $event->classification->name,
            ] : null,
            'publish_start_at' => $event->publish_start_at?->toIso8601String(),
            'publish_end_at' => $event->publish_end_at?->toIso8601String(),
            'batches_count' => $event->batches_count ?? $event->batches()->count(),
            'created_at' => $event->created_at?->toIso8601String(),
        ];
    }

    protected function serializeEvent(Event $event): array
    {
        $event->loadMissing('classification');

        return [
            'id' => $event->id,
            'title' => $event->title,
            'description' => $event->description,
            'phase' => $event->displayPhase(),
            'event_classification_id' => $event->event_classification_id,
            'classification' => $event->classification ? [
                'id' => $event->classification->id,
                'name' => $event->classification->name,
            ] : null,
            'publish_start_at' => $event->publish_start_at?->format('Y-m-d\TH:i'),
            'publish_end_at' => $event->publish_end_at?->format('Y-m-d\TH:i'),
        ];
    }

    protected function serializeBatch(EventBatch $batch): array
    {
        $confirmed = (int) ($batch->confirmed_count ?? $batch->confirmedEnrollments()->count());

        return [
            'id' => $batch->id,
            'event_id' => $batch->event_id,
            'name' => $batch->name,
            'specialty' => $batch->specialty,
            'session_date' => $batch->sessionDateYmd(),
            'start_time' => substr($this->formatTime($batch->start_time), 0, 5),
            'end_time' => substr($this->formatTime($batch->end_time), 0, 5),
            'sessions_count' => $batch->sessions_count,
            'material' => $batch->material,
            'max_participants' => $batch->max_participants,
            'allow_cross_batch_duplicate' => $batch->allow_cross_batch_duplicate,
            'allow_cross_event_enrollment' => $batch->allow_cross_event_enrollment,
            'confirmed_count' => $confirmed,
            'remaining_slots' => $batch->isUnlimitedCapacity()
                ? null
                : max(0, (int) $batch->max_participants - $confirmed),
            'is_unlimited' => $batch->isUnlimitedCapacity(),
        ];
    }
}
