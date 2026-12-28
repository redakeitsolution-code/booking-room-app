<?php

namespace Tests\Feature;

use App\Models\VoucherRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Concerns\CreatesVoucherData;
use Tests\TestCase;

class VoucherWorkflowTest extends TestCase
{
    use CreatesVoucherData;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
    }

    private function completionPayload(array $overrides = []): array
    {
        return [
            'nominal' => 150000,
            'hull_number' => 'BB 1234',
            'driver_name' => 'Pak Budi',
            'photo' => UploadedFile::fake()->image('struk.jpg', 600, 800),
            ...$overrides,
        ];
    }

    public function test_admin_validates_pending_request(): void
    {
        $period = $this->activePeriod();
        $request = $this->makeVoucherRequest($this->regularUser(), $period, 'SED');
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('admin.voucher-requests.validate', $request), ['serial_number' => ' sed-001 '])
            ->assertSessionHas('success');

        $fresh = $request->fresh();
        $this->assertSame('on_progress', $fresh->status);
        $this->assertSame(['SED-001'], $fresh->voucherNumbers());
        $this->assertNull($fresh->serial_number);
        $this->assertSame((int) $admin->id, (int) $fresh->validated_by);
        $this->assertNotNull($fresh->validated_at);
    }

    public function test_only_pending_requests_can_be_validated(): void
    {
        $period = $this->activePeriod();
        $request = $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_CANCELLED);

        $this->actingAs($this->admin())
            ->post(route('admin.voucher-requests.validate', $request), ['serial_number' => 'SED-001'])
            ->assertSessionHas('error');

        $this->assertSame('cancelled', $request->fresh()->status);
    }

    public function test_sub_admin_can_only_process_own_departments(): void
    {
        $period = $this->activePeriod(['SED' => 5, 'FPD' => 5]);
        $sed = $this->makeVoucherRequest($this->regularUser(), $period, 'SED');
        $fpd = $this->makeVoucherRequest($this->regularUser(), $period, 'FPD');
        $subAdmin = $this->subAdmin(['SED']);

        $this->actingAs($subAdmin)->post(route('admin.voucher-requests.validate', $sed), ['serial_number' => 'SED-001'])->assertSessionHas('success');
        $this->actingAs($subAdmin)->post(route('admin.voucher-requests.validate', $fpd), ['serial_number' => 'FPD-001'])->assertForbidden();
        $this->actingAs($subAdmin)
            ->post(route('admin.voucher-requests.cancel', $fpd), ['cancel_reason' => 'x'])
            ->assertForbidden();

        $this->assertSame('on_progress', $sed->fresh()->status);
        $this->assertSame('pending', $fpd->fresh()->status);
    }

    public function test_request_list_is_scoped_for_sub_admin(): void
    {
        $period = $this->activePeriod(['SED' => 5, 'FPD' => 5]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED');
        $this->makeVoucherRequest($this->regularUser(), $period, 'FPD');
        $this->makeVoucherRequest($this->regularUser(), $period, 'FPD', VoucherRequest::STATUS_DONE);

        $this->actingAs($this->subAdmin(['FPD']))
            ->get(route('admin.voucher-requests.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Vouchers/Requests')
                ->has('requests.data', 2)
                ->where('requests.data.0.status', 'pending')
                ->where('statusCounts.all', 2)
                ->where('statusCounts.pending', 1)
                ->where('statusCounts.done', 1)
                ->has('departments', 1)
                ->where('departments.0.code', 'FPD'));

        $this->actingAs($this->admin())
            ->get(route('admin.voucher-requests.index', ['status' => 'pending']))
            ->assertInertia(fn (Assert $page) => $page
                ->has('requests.data', 2)
                ->where('statusCounts.all', 3));
    }

    public function test_manager_cancels_with_reason_and_quota_returns(): void
    {
        $period = $this->activePeriod(['SED' => 1]);
        $request = $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_ON_PROGRESS);
        $subAdmin = $this->subAdmin(['SED']);

        $this->actingAs($subAdmin)
            ->post(route('admin.voucher-requests.cancel', $request), ['cancel_reason' => ''])
            ->assertSessionHasErrors('cancel_reason');

        $this->actingAs($subAdmin)
            ->post(route('admin.voucher-requests.cancel', $request), ['cancel_reason' => 'Perjalanan dibatalkan'])
            ->assertSessionHas('success');

        $fresh = $request->fresh();
        $this->assertSame('cancelled', $fresh->status);
        $this->assertSame('Perjalanan dibatalkan', $fresh->cancel_reason);
        $this->assertSame(1, $this->quotaFor($period, 'SED')->remaining());
    }

    public function test_done_request_cannot_be_cancelled(): void
    {
        $period = $this->activePeriod();
        $request = $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_DONE);

        $this->actingAs($this->admin())
            ->post(route('admin.voucher-requests.cancel', $request), ['cancel_reason' => 'Salah input'])
            ->assertSessionHas('error');

        $this->assertSame('done', $request->fresh()->status);
    }

    public function test_owner_completes_request_with_private_photo(): void
    {
        $period = $this->activePeriod();
        $owner = $this->regularUser();
        $request = $this->makeVoucherRequest($owner, $period, 'SED', VoucherRequest::STATUS_ON_PROGRESS);

        $this->actingAs($owner)
            ->post(route('user.vouchers.complete', $request), $this->completionPayload())
            ->assertSessionHasNoErrors()
            ->assertSessionHas('success');

        $fresh = $request->fresh();
        $this->assertSame('done', $fresh->status);
        $this->assertSame(150000, $fresh->nominal);
        $this->assertSame('BB 1234', $fresh->hull_number);
        $this->assertSame('Pak Budi', $fresh->driver_name);
        $this->assertSame((int) $owner->id, (int) $fresh->completed_by);
        Storage::disk('local')->assertExists($fresh->photo_path);
        $this->assertStringStartsWith('voucher-photos/', $fresh->photo_path);
    }

    public function test_sub_admin_can_complete_on_behalf_of_user(): void
    {
        $period = $this->activePeriod();
        $request = $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_ON_PROGRESS);
        $subAdmin = $this->subAdmin(['SED']);

        $this->actingAs($subAdmin)
            ->post(route('user.vouchers.complete', $request), $this->completionPayload())
            ->assertSessionHas('success');

        $fresh = $request->fresh();
        $this->assertSame('done', $fresh->status);
        $this->assertSame((int) $subAdmin->id, (int) $fresh->completed_by);
    }

    public function test_others_cannot_complete_request(): void
    {
        $period = $this->activePeriod(['SED' => 5, 'FPD' => 5]);
        $request = $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_ON_PROGRESS);

        $this->actingAs($this->regularUser())
            ->post(route('user.vouchers.complete', $request), $this->completionPayload())
            ->assertForbidden();

        $this->actingAs($this->subAdmin(['FPD']))
            ->post(route('user.vouchers.complete', $request), $this->completionPayload())
            ->assertForbidden();

        $this->assertSame('on_progress', $request->fresh()->status);
    }

    public function test_completion_requires_on_progress_status_and_valid_form(): void
    {
        $period = $this->activePeriod();
        $owner = $this->regularUser();
        $pending = $this->makeVoucherRequest($owner, $period, 'SED');

        $this->actingAs($owner)
            ->post(route('user.vouchers.complete', $pending), $this->completionPayload())
            ->assertSessionHas('error');
        $this->assertSame('pending', $pending->fresh()->status);
        $this->assertSame([], Storage::disk('local')->allFiles());

        $onProgress = $this->makeVoucherRequest($owner, $period, 'FPD', VoucherRequest::STATUS_ON_PROGRESS);

        $this->actingAs($owner)
            ->post(route('user.vouchers.complete', $onProgress), $this->completionPayload([
                'nominal' => 'abc',
                'hull_number' => '',
                'photo' => UploadedFile::fake()->create('dokumen.pdf', 100, 'application/pdf'),
            ]))
            ->assertSessionHasErrors(['nominal', 'hull_number', 'photo']);

        $this->actingAs($owner)
            ->post(route('user.vouchers.complete', $onProgress), $this->completionPayload([
                'photo' => UploadedFile::fake()->image('besar.jpg')->size(3000),
            ]))
            ->assertSessionHasErrors('photo');
    }

    public function test_photo_is_only_visible_to_owner_and_managers(): void
    {
        $period = $this->activePeriod(['SED' => 5, 'FPD' => 5]);
        $owner = $this->regularUser();
        $request = $this->makeVoucherRequest($owner, $period, 'SED', VoucherRequest::STATUS_ON_PROGRESS);
        $this->actingAs($owner)->post(route('user.vouchers.complete', $request), $this->completionPayload());

        $this->actingAs($owner)->get(route('user.vouchers.photo', $request))->assertOk();
        $this->actingAs($this->admin())->get(route('user.vouchers.photo', $request))->assertOk();
        $this->actingAs($this->subAdmin(['SED']))->get(route('user.vouchers.photo', $request))->assertOk();

        $this->actingAs($this->regularUser())->get(route('user.vouchers.photo', $request))->assertForbidden();
        $this->actingAs($this->subAdmin(['FPD']))->get(route('user.vouchers.photo', $request))->assertForbidden();
    }
}
