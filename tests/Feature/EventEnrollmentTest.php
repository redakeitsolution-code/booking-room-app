<?php

namespace Tests\Feature;

use App\Models\Event;
use App\Models\EventBatch;
use App\Models\EventEnrollment;
use App\Models\User;
use App\Services\EventEnrollmentService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EventEnrollmentTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_enroll_in_open_event_batch(): void
    {
        $event = Event::factory()->published()->create();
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
        $event = Event::factory()->published()->create();
        $batchA = EventBatch::factory()->for($event)->create(['allow_cross_batch_duplicate' => false]);
        $batchB = EventBatch::factory()->for($event)->create(['allow_cross_batch_duplicate' => false]);
        $user = User::factory()->create(['role' => 'user']);

        $this->actingAs($user)->post(route('user.event-batches.enroll', $batchA))->assertSessionHas('success');
        $this->actingAs($user)->post(route('user.event-batches.enroll', $batchB))->assertSessionHas('error');
    }

    public function test_user_can_enroll_second_batch_when_target_allows_cross_batch_duplicate(): void
    {
        $event = Event::factory()->published()->create();
        $batchA = EventBatch::factory()->for($event)->create(['allow_cross_batch_duplicate' => false]);
        $batchB = EventBatch::factory()->for($event)->create(['allow_cross_batch_duplicate' => true]);
        $user = User::factory()->create(['role' => 'user']);

        $this->actingAs($user)->post(route('user.event-batches.enroll', $batchA))->assertSessionHas('success');
        $this->actingAs($user)->post(route('user.event-batches.enroll', $batchB))->assertSessionHas('success');
        $this->assertEquals(2, EventEnrollment::where('user_id', $user->id)->where('status', 'confirmed')->count());
    }

    public function test_user_cannot_enroll_other_event_when_active_elsewhere(): void
    {
        $eventA = Event::factory()->published()->create();
        $eventB = Event::factory()->published()->create();
        $batchA = EventBatch::factory()->for($eventA)->create();
        $batchB = EventBatch::factory()->for($eventB)->create(['allow_cross_event_enrollment' => false]);
        $user = User::factory()->create(['role' => 'user']);

        $this->actingAs($user)->post(route('user.event-batches.enroll', $batchA))->assertSessionHas('success');
        $this->actingAs($user)->post(route('user.event-batches.enroll', $batchB))->assertSessionHas('error');
    }

    public function test_user_can_enroll_other_event_when_target_batch_allows_cross_event(): void
    {
        $eventA = Event::factory()->published()->create();
        $eventB = Event::factory()->published()->create();
        $batchA = EventBatch::factory()->for($eventA)->create();
        $batchB = EventBatch::factory()->for($eventB)->allowsCrossEvent()->create();
        $user = User::factory()->create(['role' => 'user']);

        $this->actingAs($user)->post(route('user.event-batches.enroll', $batchA))->assertSessionHas('success');
        $this->actingAs($user)->post(route('user.event-batches.enroll', $batchB))->assertSessionHas('success');
    }

    public function test_user_can_enroll_other_event_after_cancelling_previous(): void
    {
        $eventA = Event::factory()->published()->create();
        $eventB = Event::factory()->published()->create();
        $batchA = EventBatch::factory()->for($eventA)->create();
        $batchB = EventBatch::factory()->for($eventB)->create();
        $user = User::factory()->create(['role' => 'user']);

        $this->actingAs($user)->post(route('user.event-batches.enroll', $batchA))->assertSessionHas('success');
        $this->actingAs($user)->post(route('user.event-batches.cancel-enrollment', $batchA))->assertSessionHas('success');
        $this->actingAs($user)->post(route('user.event-batches.enroll', $batchB))->assertSessionHas('success');
    }

    public function test_view_only_user_cannot_enroll(): void
    {
        $event = Event::factory()->published()->create();
        $batch = EventBatch::factory()->for($event)->create();
        $user = User::factory()->create(['role' => 'user', 'events_access' => 'view']);

        $this->actingAs($user)->post(route('user.event-batches.enroll', $batch))->assertForbidden();
    }

    public function test_second_user_cannot_enroll_when_quota_full(): void
    {
        $event = Event::factory()->published()->create();
        $batch = EventBatch::factory()->for($event)->create(['max_participants' => 1]);
        $u1 = User::factory()->create(['role' => 'user']);
        $u2 = User::factory()->create(['role' => 'user']);

        $this->actingAs($u1)->post(route('user.event-batches.enroll', $batch))->assertSessionHas('success');
        $this->actingAs($u2)->post(route('user.event-batches.enroll', $batch))->assertSessionHas('error');

        $this->assertDatabaseHas('event_enrollments', ['user_id' => $u1->id, 'status' => 'confirmed']);
        $this->assertDatabaseMissing('event_enrollments', ['user_id' => $u2->id]);
    }

    public function test_enroll_eligibility_blocks_when_quota_full(): void
    {
        $event = Event::factory()->published()->create();
        $batch = EventBatch::factory()->for($event)->create(['max_participants' => 1]);
        $u1 = User::factory()->create(['role' => 'user']);
        $u2 = User::factory()->create(['role' => 'user']);

        EventEnrollment::create([
            'event_batch_id' => $batch->id,
            'user_id' => $u1->id,
            'status' => 'confirmed',
        ]);

        $batch->setRelation('event', $event);
        $service = app(EventEnrollmentService::class);

        $result = $service->enrollEligibility($u2, $batch, null, collect(), 1);

        $this->assertFalse($result['can_enroll']);
        $this->assertSame('Kuota kelas ini sudah penuh.', $result['reason']);
    }

    public function test_unlimited_batch_accepts_multiple_confirmed(): void
    {
        $event = Event::factory()->published()->create();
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
        $event = Event::factory()->published()->create();
        $batch = EventBatch::factory()->for($event)->create();

        $this->post(route('user.event-batches.enroll', $batch))->assertRedirect(route('login'));
    }

    public function test_enroll_eligibility_blocks_second_batch_in_same_event(): void
    {
        $event = Event::factory()->published()->create();
        $batchA = EventBatch::factory()->for($event)->create(['allow_cross_batch_duplicate' => false]);
        $batchB = EventBatch::factory()->for($event)->create(['allow_cross_batch_duplicate' => false]);
        $user = User::factory()->create(['role' => 'user']);

        EventEnrollment::create([
            'event_batch_id' => $batchA->id,
            'user_id' => $user->id,
            'status' => 'confirmed',
        ]);

        $batchB->setRelation('event', $event);
        $active = EventEnrollment::query()->where('user_id', $user->id)->active()->with('batch')->get();
        $service = app(EventEnrollmentService::class);

        $result = $service->enrollEligibility($user, $batchB, null, $active);

        $this->assertFalse($result['can_enroll']);
        $this->assertSame('Anda sudah terdaftar pada batch lain di event ini.', $result['reason']);
    }
}
