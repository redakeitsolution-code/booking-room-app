<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreEventRequest;
use App\Http\Requests\Admin\UpdateEventRequest;
use App\Models\Event;
use App\Models\EventBatch;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class EventController extends Controller
{
    public function index(): Response
    {
        $events = Event::query()
            ->withCount('batches')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Event $e) => $this->serializeEventSummary($e));

        return Inertia::render('Admin/Events/Index', [
            'events' => $events,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Events/Create');
    }

    public function store(StoreEventRequest $request): RedirectResponse
    {
        Event::create($request->validated());

        return redirect()->route('admin.events.index')->with('success', 'Event berhasil dibuat.');
    }

    public function edit(Event $event): Response
    {
        $batches = $event->batches()
            ->orderBy('session_date')
            ->orderBy('start_time')
            ->withCount(['enrollments as confirmed_count' => fn ($q) => $q->where('status', 'confirmed')])
            ->get();

        return Inertia::render('Admin/Events/Edit', [
            'event' => $this->serializeEvent($event),
            'batches' => $batches->map(fn (EventBatch $b) => $this->serializeBatch($b)),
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

    public function participants(Event $event, \Illuminate\Http\Request $request): Response
    {
        $tab = $request->query('tab', 'upcoming');
        if (! in_array($tab, ['upcoming', 'past'], true)) {
            $tab = 'upcoming';
        }

        $now = Carbon::now();

        $enrollments = $event->batches()
            ->with(['enrollments.user'])
            ->withCount(['enrollments as confirmed_count' => fn ($q) => $q->where('status', 'confirmed')])
            ->orderBy('session_date')
            ->orderBy('start_time')
            ->get()
            ->flatMap(function (EventBatch $batch) use ($now, $tab) {
                $sessionEnd = $batch->sessionEndsAt();
                $isPast = $sessionEnd->lt($now);
                if ($tab === 'upcoming' && $isPast) {
                    return [];
                }
                if ($tab === 'past' && ! $isPast) {
                    return [];
                }

                return $batch->enrollments
                    ->whereIn('status', ['confirmed', 'waitlisted'])
                    ->map(function ($enrollment) use ($batch) {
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
            })
            ->values();

        return Inertia::render('Admin/Events/Participants', [
            'event' => $this->serializeEventSummary($event),
            'tab' => $tab,
            'enrollments' => $enrollments,
        ]);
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
            'status' => $event->status,
            'batches_count' => $event->batches_count ?? $event->batches()->count(),
            'created_at' => $event->created_at?->toIso8601String(),
        ];
    }

    protected function serializeEvent(Event $event): array
    {
        return [
            'id' => $event->id,
            'title' => $event->title,
            'description' => $event->description,
            'status' => $event->status,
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
            'confirmed_count' => $confirmed,
            'remaining_slots' => $batch->isUnlimitedCapacity()
                ? null
                : max(0, (int) $batch->max_participants - $confirmed),
            'is_unlimited' => $batch->isUnlimitedCapacity(),
        ];
    }
}
