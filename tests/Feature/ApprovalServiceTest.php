<?php

namespace Tests\Feature;

use App\Exceptions\ApprovalException;
use App\Models\ApprovalRequest;
use App\Models\Booking;
use App\Models\Department;
use App\Models\Room;
use App\Models\User;
use App\Services\ApprovalService;
use App\Services\RequestNumberService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use LogicException;
use Tests\TestCase;

class ApprovalServiceTest extends TestCase
{
    use RefreshDatabase;

    private ApprovalService $service;

    private User $admin;

    private User $head;

    private User $requester;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-12-15 09:00:00');

        $this->service = app(ApprovalService::class);
        $this->admin = User::factory()->create(['role' => 'admin']);
        $this->head = User::factory()->create(['role' => 'user']);
        $this->requester = User::factory()->create(['role' => 'user']);
    }

    private function dept(string $code = 'SED'): Department
    {
        return Department::where('code', $code)->firstOrFail();
    }

    private function booking(?string $type = null): Booking
    {
        $room = Room::firstOrCreate(['name' => 'Ruang A'], ['capacity' => 10, 'facilities' => 'TV', 'status' => 'available']);
        $attributes = [
            'user_id' => $this->requester->id,
            'department' => 'SED',
            'room_id' => $room->id,
            'title' => 'Rapat',
            'date' => '2026-12-20',
            'start_time' => '09:00:00',
            'end_time' => '10:00:00',
        ];

        if ($type === null) {
            return Booking::create($attributes);
        }

        // Jenis lain belum punya model sendiri; cukup jenisnya yang dibedakan.
        $booking = new class extends Booking
        {
            public static string $type;

            protected $table = 'bookings';

            public function getMorphClass(): string
            {
                return 'booking';
            }

            public function approvalType(): string
            {
                return self::$type;
            }
        };
        $booking::$type = $type;
        $booking->fill($attributes)->save();

        return $booking;
    }

    private function submit(?string $type = null, ?User $head = null): ApprovalRequest
    {
        return $this->service->submit($this->booking($type), $this->requester, $this->dept(), $head ?? $this->head);
    }

    private function assertRefused(callable $action, string $message): void
    {
        try {
            $action();
        } catch (ApprovalException $e) {
            $this->assertStringContainsString($message, $e->getMessage());

            return;
        }

        $this->fail("Seharusnya ditolak dengan pesan: {$message}");
    }

    public function test_submit_creates_number_steps_and_audit_log(): void
    {
        $request = $this->submit()->fresh();

        $this->assertSame('INT/SED/2026/12/0001', $request->request_number);
        $this->assertSame('pending', $request->status);
        $this->assertSame(['admin', 'head'], $request->steps->pluck('role')->all());
        $this->assertSame('booking', $request->approvable_type);
        $this->assertSame('pending', $request->approvable->status);
        $this->assertSame(['submitted'], $request->logs->pluck('action')->all());
        $this->assertSame($this->requester->name, $request->logs->first()->actor_name);
        $this->assertNotNull($request->logs->first()->created_at);
    }

    public function test_internal_and_overtime_go_to_admin_first_then_head(): void
    {
        foreach ([ApprovalRequest::TYPE_INTERNAL, ApprovalRequest::TYPE_OVERTIME] as $type) {
            $request = $this->submit($type);

            $this->assertRefused(fn () => $this->service->approve($this->head, $request), 'menunggu keputusan Admin');
            $this->service->approve($this->admin, $request);

            $fresh = $request->fresh();
            $this->assertSame('pending', $fresh->status);
            $this->assertSame('pending', $fresh->approvable->status);

            $this->assertRefused(fn () => $this->service->approve($this->admin, $request), 'menunggu keputusan Head Department');
            $this->service->approve($this->head, $request, 'Silakan');

            $fresh = $request->fresh();
            $this->assertSame('approved', $fresh->status);
            $this->assertNotNull($fresh->finished_at);
            $this->assertSame('confirmed', $fresh->approvable->status);
            $this->assertSame([$this->admin->id, $this->head->id], $fresh->steps->pluck('decided_by')->map(fn ($id) => (int) $id)->all());
            $this->assertSame(['submitted', 'approved', 'approved'], $fresh->logs->pluck('action')->all());
            $this->assertSame('Silakan', $fresh->logs->last()->note);
        }
    }

    public function test_external_goes_to_head_first_then_admin(): void
    {
        $request = $this->submit(ApprovalRequest::TYPE_EXTERNAL);

        $this->assertStringStartsWith('EXT/SED/', $request->request_number);
        $this->assertRefused(fn () => $this->service->approve($this->admin, $request), 'menunggu keputusan Head Department');

        $this->service->approve($this->head, $request);
        $this->assertSame('pending', $request->fresh()->status);

        $this->service->approve($this->admin, $request);
        $this->assertSame('approved', $request->fresh()->status);
    }

    public function test_only_the_chosen_head_decides_the_head_step(): void
    {
        $request = $this->submit();
        $otherUser = User::factory()->create(['role' => 'user']);
        $subAdmin = User::factory()->create(['role' => 'sub_admin']);

        $this->assertRefused(fn () => $this->service->approve($subAdmin, $request), 'tidak bisa Anda proses');
        $this->service->approve($this->admin, $request);
        $this->assertRefused(fn () => $this->service->approve($otherUser, $request), 'tidak bisa Anda proses');
        $this->assertRefused(fn () => $this->service->reject($otherUser, $request, 'x'), 'tidak bisa Anda proses');
    }

    public function test_head_who_is_also_admin_cannot_decide_both_steps(): void
    {
        $adminHead = User::factory()->create(['role' => 'admin']);
        $request = $this->submit(head: $adminHead);

        $this->assertRefused(fn () => $this->service->approve($adminHead, $request), 'menunggu keputusan Admin');
        $this->service->approve($this->admin, $request);
        $this->service->approve($adminHead, $request);

        $this->assertSame('approved', $request->fresh()->status);
    }

    public function test_invalid_head_is_refused_and_nothing_is_saved(): void
    {
        $this->assertRefused(fn () => $this->submit(head: $this->requester), 'diri sendiri');
        $this->assertRefused(fn () => $this->submit(head: $this->admin), 'Belum ada Admin lain');

        $this->assertSame(0, ApprovalRequest::count());
        $this->assertSame(0, DB::table('request_number_sequences')->count());
    }

    public function test_rejection_needs_reason_and_ends_the_request(): void
    {
        $request = $this->submit();

        $this->assertRefused(fn () => $this->service->reject($this->admin, $request, '  '), 'Alasan penolakan wajib');
        $this->service->reject($this->admin, $request, 'Ruangan dipakai direksi');

        $fresh = $request->fresh();
        $this->assertSame('rejected', $fresh->status);
        $this->assertSame('rejected', $fresh->approvable->status);
        $this->assertSame(['rejected', 'pending'], $fresh->steps->pluck('status')->all());
        $this->assertSame('Ruangan dipakai direksi', $fresh->logs->last()->note);

        $this->assertRefused(fn () => $this->service->approve($this->head, $request), 'tidak menunggu persetujuan');
        $this->assertRefused(fn () => $this->service->cancel($this->requester, $request), 'tidak bisa dibatalkan lagi');
    }

    public function test_past_schedule_can_only_be_rejected(): void
    {
        $request = $this->submit();
        $this->travelTo('2026-12-20 09:01:00');

        $this->assertRefused(fn () => $this->service->approve($this->admin, $request), 'sudah lewat');
        $this->service->reject($this->admin, $request, 'Terlambat');

        $this->assertSame('rejected', $request->fresh()->status);
    }

    public function test_requester_or_admin_can_cancel(): void
    {
        $byOwner = $this->submit();
        $this->assertRefused(fn () => $this->service->cancel($this->head, $byOwner), 'tidak memiliki izin');
        $this->service->cancel($this->requester, $byOwner);
        $this->assertSame('cancelled', $byOwner->fresh()->status);
        $this->assertSame('cancelled', $byOwner->fresh()->approvable->status);

        $byAdmin = $this->submit();
        $this->service->approve($this->admin, $byAdmin);
        $this->service->approve($this->head, $byAdmin);
        $this->assertRefused(fn () => $this->service->cancel($this->admin, $byAdmin), 'Alasan pembatalan wajib');
        $this->service->cancel($this->admin, $byAdmin, 'Gedung ditutup');
        $this->assertSame('cancelled', $byAdmin->fresh()->status);
    }

    public function test_failing_approvable_rolls_back_everything(): void
    {
        $request = $this->submit();
        $request->approvable->update(['status' => 'completed']);

        $this->assertRefused(fn () => $this->service->cancel($this->requester, $request), 'sudah selesai');

        $this->assertSame('pending', $request->fresh()->status);
        $this->assertSame(['submitted'], $request->fresh()->logs->pluck('action')->all());
    }

    public function test_numbers_are_separate_per_type_department_and_month(): void
    {
        $numbers = app(RequestNumberService::class);

        $this->assertSame('INT/SED/2026/12/0001', $numbers->next('internal', $this->dept()));
        $this->assertSame('INT/SED/2026/12/0002', $numbers->next('internal', $this->dept()));
        $this->assertSame('EXT/SED/2026/12/0001', $numbers->next('external', $this->dept()));
        $this->assertSame('LBR/FPD/2026/12/0001', $numbers->next('overtime', $this->dept('FPD')));

        $this->travelTo('2027-01-01 00:00:00');
        $this->assertSame('INT/SED/2027/01/0001', $numbers->next('internal', $this->dept()));
    }

    public function test_audit_trail_cannot_be_changed_or_deleted(): void
    {
        $log = $this->submit()->logs()->first();

        foreach ([fn () => $log->update(['note' => 'x']), fn () => $log->delete()] as $action) {
            try {
                $action();
                $this->fail('Audit trail seharusnya tidak bisa diubah.');
            } catch (LogicException) {
                $this->assertNull($log->fresh()->note);
            }
        }
    }

    public function test_policy_limits_who_can_view(): void
    {
        $request = $this->submit();

        foreach ([$this->requester, $this->head, $this->admin] as $user) {
            $this->assertTrue($user->can('view', $request));
        }

        $this->assertFalse(User::factory()->create(['role' => 'user'])->can('view', $request));
        $this->assertTrue($this->admin->can('decide', $request));
        $this->assertFalse($this->head->can('decide', $request));
    }

    public function test_users_and_departments_with_approval_history_cannot_be_deleted(): void
    {
        $this->submit();

        foreach ([$this->requester, $this->head] as $user) {
            $this->actingAs($this->admin)->delete(route('admin.users.destroy', $user))->assertSessionHas('error');
            $this->assertNotNull($user->fresh());
        }

        Booking::query()->update(['department' => null]);
        $this->assertTrue($this->dept()->isInUse());
        $this->assertFalse($this->dept('FPD')->isInUse());
    }
}
