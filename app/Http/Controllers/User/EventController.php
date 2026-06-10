<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\EventBatch;
use App\Models\EventEnrollment;
use App\Services\EventEnrollmentService;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class EventController extends Controller
{
    public function index(): Response
    {
        $userId = Auth::id();

        $myUpcoming = EventEnrollment::query()
            ->where('user_id', $userId)
            ->where('status', 'confirmed')
            ->with(['batch.event.classification'])
            ->get()
            ->map(function ($enrollment) {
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
                        'classification' => $event->classification ? [
                            'id' => $event->classification->id,
                            'name' => $event->classification->name,
                        ] : null,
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
            })
            ->filter(fn ($i) => ! $i['is_past'])
            ->sortBy('session_end_at')
            ->values();

        $availableEvents = Event::query()
            ->visibleToUsers()
            ->with('classification')
            ->withCount('batches')
            ->with(['batches' => fn ($q) => $q->orderBy('session_date')->orderBy('start_time')->limit(1)])
            ->orderByDesc('created_at')
            ->get()
            ->map(function (Event $e) {
                $firstBatch = $e->batches->first();

                return [
                    'id' => $e->id,
                    'title' => $e->title,
                    'description' => $e->description,
                    'batches_count' => $e->batches_count,
                    'phase' => $e->displayPhase(),
                    'classification' => $e->classification ? [
                        'id' => $e->classification->id,
                        'name' => $e->classification->name,
                    ] : null,
                    'publish_start_at' => $e->publish_start_at?->toIso8601String(),
                    'publish_end_at' => $e->publish_end_at?->toIso8601String(),
                    'earliest_session_date' => $firstBatch?->sessionDateYmd(),
                ];
            });

        return Inertia::render('User/Events/Index', [
            'myUpcoming' => $myUpcoming,
            'availableEvents' => $availableEvents,
            'canEnroll' => Auth::user()?->canEnrollEvents() ?? false,
        ]);
    }

    public function show(Event $event, EventEnrollmentService $enrollmentService): Response
    {
        if (! $event->isVisibleToUsers()) {
            abort(404);
        }

        $user = Auth::user();
        $userId = $user->id;

        $batchIds = $event->batches()->pluck('id');
        $enrollmentByBatch = EventEnrollment::query()
            ->where('user_id', $userId)
            ->whereIn('event_batch_id', $batchIds)
            ->get()
            ->keyBy('event_batch_id');

        $activeEnrollments = EventEnrollment::query()
            ->where('user_id', $userId)
            ->active()
            ->with('batch')
            ->get();

        $event->load('classification');

        $batches = $event->batches()
            ->orderBy('session_date')
            ->orderBy('start_time')
            ->withCount(['enrollments as confirmed_count' => fn ($q) => $q->where('status', 'confirmed')])
            ->get()
            ->map(function (EventBatch $batch) use ($enrollmentByBatch, $activeEnrollments, $enrollmentService, $user, $event) {
                $confirmed = (int) $batch->confirmed_count;
                $enrollment = $enrollmentByBatch->get($batch->id);
                $batch->setRelation('event', $event);

                $eligibility = $enrollmentService->enrollEligibility(
                    $user,
                    $batch,
                    $enrollment,
                    $activeEnrollments,
                    $confirmed,
                );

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
                    'allow_cross_event_enrollment' => $batch->allow_cross_event_enrollment,
                    'confirmed_count' => $confirmed,
                    'remaining_slots' => $batch->isUnlimitedCapacity()
                        ? null
                        : max(0, (int) $batch->max_participants - $confirmed),
                    'is_unlimited' => $batch->isUnlimitedCapacity(),
                    'my_enrollment_status' => $enrollment?->status,
                    'is_past' => $batch->sessionEndsAt()->isPast(),
                    'can_enroll' => $eligibility['can_enroll'],
                    'enroll_block_reason' => $eligibility['reason'],
                ];
            });

        return Inertia::render('User/Events/Show', [
            'event' => [
                'id' => $event->id,
                'title' => $event->title,
                'description' => $event->description,
                'phase' => $event->displayPhase(),
                'classification' => $event->classification ? [
                    'id' => $event->classification->id,
                    'name' => $event->classification->name,
                ] : null,
                'enrollment_open' => $event->isEnrollmentOpen(),
                'publish_start_at' => $event->publish_start_at?->toIso8601String(),
                'publish_end_at' => $event->publish_end_at?->toIso8601String(),
            ],
            'batches' => $batches,
            'canEnroll' => Auth::user()?->canEnrollEvents() ?? false,
        ]);
    }

    public function history(): Response
    {
        $userId = Auth::id();

        $rows = EventEnrollment::query()
            ->where('user_id', $userId)
            ->where('status', 'confirmed')
            ->with(['batch.event.classification'])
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
                    'classification' => $event->classification ? [
                        'id' => $event->classification->id,
                        'name' => $event->classification->name,
                    ] : null,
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

        $past = $items->filter(fn ($i) => $i['is_past'])->sortByDesc('session_end_at')->values();

        return Inertia::render('User/Events/History', [
            'past' => $past,
        ]);
    }
}
