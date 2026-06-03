<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\EventBatch;
use App\Models\EventEnrollment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EventCalendarTest extends TestCase
{
    use RefreshDatabase;

    public function test_calendar_includes_confirmed_enrollment_as_enrolled_item(): void
    {
        $user = User::factory()->create(['role' => 'user', 'events_access' => 'view']);
        $event = Event::factory()->published()->create();
        $sessionDate = now()->addDays(10)->format('Y-m-d');
        $batch = EventBatch::factory()->for($event)->create(['session_date' => $sessionDate]);

        EventEnrollment::create([
            'event_batch_id' => $batch->id,
            'user_id' => $user->id,
            'status' => 'confirmed',
        ]);

        $response = $this->actingAs($user)->get(route('user.events.calendar'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('User/Events/Calendar')
            ->has('calendarItems', 1)
            ->where('calendarItems.0.is_enrolled', true)
            ->where('calendarItems.0.date', $batch->sessionDateYmd())
            ->where('calendarItems.0.enrollment_status', 'confirmed')
        );
    }

    public function test_calendar_does_not_duplicate_enrolled_batch_as_available(): void
    {
        $user = User::factory()->create(['role' => 'user', 'events_access' => 'view']);
        $event = Event::factory()->published()->create();
        $batch = EventBatch::factory()->for($event)->create([
            'session_date' => now()->addDays(5)->format('Y-m-d'),
        ]);

        EventEnrollment::create([
            'event_batch_id' => $batch->id,
            'user_id' => $user->id,
            'status' => 'confirmed',
        ]);

        $response = $this->actingAs($user)->get(route('user.events.calendar'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->has('calendarItems', 1)
            ->where('calendarItems.0.batch_id', $batch->id)
            ->where('calendarItems.0.is_enrolled', true)
        );
    }
}
