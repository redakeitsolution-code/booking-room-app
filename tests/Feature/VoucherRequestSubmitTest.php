<?php

namespace Tests\Feature;

use App\Models\VoucherRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Concerns\CreatesVoucherData;
use Tests\TestCase;

class VoucherRequestSubmitTest extends TestCase
{
    use CreatesVoucherData;
    use RefreshDatabase;

    public function test_user_can_request_voucher_and_quota_is_reserved(): void
    {
        $period = $this->activePeriod(['SED' => 2]);
        $user = $this->regularUser();

        $this->actingAs($user)
            ->post(route('user.vouchers.store'), $this->submitPayload('SED'))
            ->assertSessionHasNoErrors()
            ->assertSessionHas('success')
            ->assertRedirect(route('user.vouchers.index'));

        $this->assertDatabaseHas('voucher_requests', [
            'user_id' => $user->id,
            'voucher_quota_id' => $this->quotaFor($period, 'SED')->id,
            'status' => 'pending',
            'location_to' => 'Bandara Soekarno-Hatta',
        ]);
        $this->assertSame(1, $this->quotaFor($period, 'SED')->remaining());
    }

    public function test_request_is_rejected_when_quota_is_used_up(): void
    {
        $period = $this->activePeriod(['FPD' => 1]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'FPD');

        $this->actingAs($this->regularUser())
            ->post(route('user.vouchers.store'), $this->submitPayload('FPD'))
            ->assertSessionHas('error');

        $this->assertSame(1, VoucherRequest::count());
    }

    public function test_user_can_request_only_once_per_department_per_period(): void
    {
        $this->activePeriod(['SED' => 5, 'FPD' => 5]);
        $user = $this->regularUser();

        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('SED'))->assertSessionHas('success');
        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('SED'))->assertSessionHas('error');
        // Departemen lain tetap boleh
        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('FPD'))->assertSessionHas('success');

        $this->assertSame(2, VoucherRequest::where('user_id', $user->id)->count());
    }

    public function test_once_per_department_rule_resets_in_a_new_period(): void
    {
        $user = $this->regularUser();
        $old = $this->periodBetween(now()->subMonth()->startOfMonth()->toDateString(), now()->subMonth()->endOfMonth()->toDateString(), ['SED' => 5], 'Lalu');
        $this->makeVoucherRequest($user, $old, 'SED', VoucherRequest::STATUS_DONE);
        $this->periodBetween(now()->startOfMonth()->toDateString(), now()->endOfMonth()->toDateString(), ['SED' => 5], 'Sekarang');

        $this->actingAs($user)
            ->post(route('user.vouchers.store'), $this->submitPayload('SED'))
            ->assertSessionHas('success');
    }

    public function test_cancelled_request_returns_quota_and_allows_new_request(): void
    {
        $period = $this->activePeriod(['FPD' => 1]);
        $user = $this->regularUser();

        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('FPD'))->assertSessionHas('success');
        $first = VoucherRequest::firstOrFail();

        $this->actingAs($user)->post(route('user.vouchers.cancel', $first))->assertSessionHas('success');

        $this->assertSame('cancelled', $first->fresh()->status);
        $this->assertSame((int) $user->id, (int) $first->fresh()->cancelled_by);
        $this->assertSame(1, $this->quotaFor($period, 'FPD')->remaining());

        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('FPD'))->assertSessionHas('success');
        $this->assertSame(1, VoucherRequest::where('status', 'pending')->count());
    }

    public function test_request_is_rejected_without_active_period(): void
    {
        $this->periodBetween(now()->addMonth()->startOfMonth()->toDateString(), now()->addMonth()->endOfMonth()->toDateString(), ['SED' => 5], 'Nanti');

        $this->actingAs($this->regularUser())
            ->post(route('user.vouchers.store'), $this->submitPayload('SED'))
            ->assertSessionHas('error');

        $this->assertSame(0, VoucherRequest::count());
    }

    public function test_request_is_rejected_for_department_without_quota_or_inactive(): void
    {
        $this->activePeriod(['SED' => 5, 'FPD' => 5]);
        $this->dept('FPD')->update(['is_active' => false]);
        $user = $this->regularUser();

        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('BCS'))->assertSessionHas('error');
        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('FPD'))->assertSessionHas('error');

        $this->assertSame(0, VoucherRequest::count());
    }

    public function test_request_form_is_validated(): void
    {
        $this->activePeriod();
        $user = $this->regularUser();

        $this->actingAs($user)
            ->post(route('user.vouchers.store'), $this->submitPayload('SED', [
                'date_from' => now()->subDay()->toDateString(),
                'location_from' => '',
            ]))
            ->assertSessionHasErrors(['date_from', 'location_from']);

        $this->actingAs($user)
            ->post(route('user.vouchers.store'), $this->submitPayload('SED', [
                'date_from' => now()->addDays(3)->toDateString(),
                'date_to' => now()->addDay()->toDateString(),
            ]))
            ->assertSessionHasErrors('date_to');
    }

    public function test_user_cannot_cancel_request_after_validation_or_others_request(): void
    {
        $period = $this->activePeriod(['SED' => 5]);
        $owner = $this->regularUser();
        $onProgress = $this->makeVoucherRequest($owner, $period, 'SED', VoucherRequest::STATUS_ON_PROGRESS);
        $others = $this->makeVoucherRequest($this->regularUser(), $period, 'SED');

        $this->actingAs($owner)->post(route('user.vouchers.cancel', $onProgress))->assertSessionHas('error');
        $this->actingAs($owner)->post(route('user.vouchers.cancel', $others))->assertForbidden();

        $this->assertSame('on_progress', $onProgress->fresh()->status);
        $this->assertSame('pending', $others->fresh()->status);
    }

    public function test_voucher_page_shows_remaining_quota_and_own_requests_only(): void
    {
        $period = $this->activePeriod(['SED' => 3, 'FPD' => 2]);
        $user = $this->regularUser();
        $this->makeVoucherRequest($user, $period, 'SED');
        $this->makeVoucherRequest($this->regularUser(), $period, 'FPD');

        $this->actingAs($user)
            ->get(route('user.vouchers.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('User/Vouchers/Index')
                ->where('activePeriod.id', $period->id)
                ->has('departmentOptions', 2)
                ->where('departmentOptions.0.code', 'FPD')
                ->where('departmentOptions.0.remaining', 1)
                ->where('departmentOptions.0.already_requested', false)
                ->where('departmentOptions.1.code', 'SED')
                ->where('departmentOptions.1.remaining', 2)
                ->where('departmentOptions.1.already_requested', true)
                ->has('requests.data', 1)
                ->where('requests.data.0.department.code', 'SED')
                ->where('requests.data.0.status_label', 'Pending'));
    }
}
