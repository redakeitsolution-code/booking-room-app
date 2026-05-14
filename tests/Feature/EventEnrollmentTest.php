<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\EventBatch;
use App\Models\EventEnrollment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EventEnrollmentTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_enroll_in_published_batch(): void
    {
        $event = Event::factory()->create(['status' => 'published']);
        $batch = EventBatch::factory()->for($event)->create([
            'max_participants' => 5,
            'allow_cross_batch_duplicate' => false,
        ]);
        $user = User::factory()->create(['role' => 'user']);

        $response = $this->actingAs($user)->post(route('user.event-batches.enroll', $batch));

        $response->assertRedirect();
        $response->assertSessionHas('success');
        $this->assertDatabaseHas('event_enrollments', [
            'event_batch_id' => $batch->id,
            'user_id' => $user->id,
            'status' => 'confirmed',
        ]);
    }

    public function test_user_cannot_enroll_second_batch_same_event_without_cross_flag(): void
    {
        $event = Event::factory()->create(['status' => 'published']);
        $batchA = EventBatch::factory()->for($event)->create(['allow_cross_batch_duplicate' => false]);
        $batchB = EventBatch::factory()->for($event)->create(['allow_cross_batch_duplicate' => false]);
        $user = User::factory()->create(['role' => 'user']);

        $this->actingAs($user)->post(route('user.event-batches.enroll', $batchA))->assertSessionHas('success');
        $this->actingAs($user)->post(route('user.event-batches.enroll', $batchB))->assertSessionHas('error');
    }

    public function test_user_can_enroll_second_batch_when_target_allows_cross_batch_duplicate(): void
    {
        $event = Event::factory()->create(['status' => 'published']);
        $batchA = EventBatch::factory()->for($event)->create(['allow_cross_batch_duplicate' => false]);
        $batchB = EventBatch::factory()->for($event)->create(['allow_cross_batch_duplicate' => true]);
        $user = User::factory()->create(['role' => 'user']);

        $this->actingAs($user)->post(route('user.event-batches.enroll', $batchA))->assertSessionHas('success');
        $this->actingAs($user)->post(route('user.event-batches.enroll', $batchB))->assertSessionHas('success');
        $this->assertEquals(2, EventEnrollment::where('user_id', $user->id)->whereIn('status', ['confirmed', 'waitlisted'])->count());
    }

    public function test_second_user_is_waitlisted_when_quota_full(): void
    {
        $event = Event::factory()->create(['status' => 'published']);
        $batch = EventBatch::factory()->for($event)->create(['max_participants' => 1]);
        $u1 = User::factory()->create(['role' => 'user']);
        $u2 = User::factory()->create(['role' => 'user']);

        $this->actingAs($u1)->post(route('user.event-batches.enroll', $batch))->assertSessionHas('success');
        $this->actingAs($u2)->post(route('user.event-batches.enroll', $batch))->assertSessionHas('success');

        $this->assertDatabaseHas('event_enrollments', ['user_id' => $u1->id, 'status' => 'confirmed']);
        $this->assertDatabaseHas('event_enrollments', ['user_id' => $u2->id, 'status' => 'waitlisted']);
    }

    public function test_unlimited_batch_accepts_multiple_confirmed(): void
    {
        $event = Event::factory()->create(['status' => 'published']);
        $batch = EventBatch::factory()->for($event)->unlimited()->create();
        $u1 = User::factory()->create(['role' => 'user']);
        $u2 = User::factory()->create(['role' => 'user']);

        $this->actingAs($u1)->post(route('user.event-batches.enroll', $batch))->assertSessionHas('success');
        $this->actingAs($u2)->post(route('user.event-batches.enroll', $batch))->assertSessionHas('success');

        $this->assertDatabaseHas('event_enrollments', ['user_id' => $u1->id, 'status' => 'confirmed']);
        $this->assertDatabaseHas('event_enrollments', ['user_id' => $u2->id, 'status' => 'confirmed']);
    }

    public function test_guest_cannot_enroll(): void
    {
        $event = Event::factory()->create(['status' => 'published']);
        $batch = EventBatch::factory()->for($event)->create();

        $this->post(route('user.event-batches.enroll', $batch))->assertRedirect(route('login'));
    }
}
