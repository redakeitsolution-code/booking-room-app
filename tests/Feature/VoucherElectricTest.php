<?php

namespace Tests\Feature;

use App\Models\VoucherDenomination;
use App\Models\VoucherRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Concerns\CreatesVoucherData;
use Tests\TestCase;

/**
 * Voucher Elektrik (budget, pecahan, nomor seri otomatis), aturan 1x per
 * jenis per departemen, dan nomor seri saat validasi.
 */
class VoucherElectricTest extends TestCase
{
    use CreatesVoucherData;
    use RefreshDatabase;

    public function test_default_denominations_exist_from_migration(): void
    {
        $this->assertSame([100000, 200000, 300000], VoucherDenomination::activeAmounts());
    }

    public function test_electric_request_reserves_denomination_and_generates_serial(): void
    {
        $period = $this->activePeriod([], budgets: ['SED' => 500000]);
        $user = $this->regularUser();

        $this->actingAs($user)
            ->post(route('user.vouchers.store'), $this->electricPayload('SED', 200000, ['serial_number' => 'ISIAN-USER']))
            ->assertSessionHasNoErrors()
            ->assertSessionHas('success');

        $request = VoucherRequest::firstOrFail();
        $this->assertSame((int) $user->id, (int) $request->user_id);
        $this->assertSame('electric', $request->type);
        $this->assertSame(200000, $request->denomination);
        $this->assertSame('pending', $request->status);
        $this->assertSame(sprintf('EV-%s-%06d', now()->format('Ym'), $request->id), $request->serial_number);

        $quota = $this->quotaFor($period, 'SED');
        $this->assertSame(200000, $quota->electricUsed());
        $this->assertSame(300000, $quota->electricRemaining());
    }

    public function test_electric_request_is_rejected_when_budget_is_not_enough(): void
    {
        $period = $this->activePeriod([], budgets: ['SED' => 400000]);
        $this->makeElectricRequest($this->regularUser(), $period, 'SED', 300000);
        $user = $this->regularUser();

        $this->actingAs($user)
            ->get(route('user.vouchers.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('denominations', [100000, 200000, 300000])
                ->where('departmentOptions.0.electric.remaining', 100000));

        $this->actingAs($user)->post(route('user.vouchers.store'), $this->electricPayload('SED', 200000))->assertSessionHas('error');
        $this->actingAs($user)->post(route('user.vouchers.store'), $this->electricPayload('SED', 100000))->assertSessionHas('success');

        $this->assertSame(0, $this->quotaFor($period, 'SED')->electricRemaining());
    }

    public function test_cancelled_electric_request_returns_budget(): void
    {
        $period = $this->activePeriod([], budgets: ['SED' => 200000]);
        $user = $this->regularUser();

        $this->actingAs($user)->post(route('user.vouchers.store'), $this->electricPayload('SED', 200000))->assertSessionHas('success');
        $this->actingAs($user)->post(route('user.vouchers.cancel', VoucherRequest::firstOrFail()))->assertSessionHas('success');

        $this->assertSame(200000, $this->quotaFor($period, 'SED')->electricRemaining());
    }

    public function test_inactive_or_unknown_denomination_is_rejected(): void
    {
        $this->activePeriod([], budgets: ['SED' => 1000000]);
        VoucherDenomination::where('amount', 300000)->update(['is_active' => false]);
        $user = $this->regularUser();

        $this->actingAs($user)->post(route('user.vouchers.store'), $this->electricPayload('SED', 300000))->assertSessionHas('error');
        $this->actingAs($user)->post(route('user.vouchers.store'), $this->electricPayload('SED', 150000))->assertSessionHas('error');

        $this->assertSame(0, VoucherRequest::count());
    }

    public function test_department_without_budget_cannot_receive_electric_request(): void
    {
        $this->activePeriod(['SED' => 5]);

        $this->actingAs($this->regularUser())
            ->post(route('user.vouchers.store'), $this->electricPayload('SED'))
            ->assertSessionHas('error');

        $this->assertSame(0, VoucherRequest::count());
    }

    public function test_once_rule_applies_per_type_then_department(): void
    {
        $this->activePeriod(['SED' => 5, 'FPD' => 5], budgets: ['SED' => 1000000, 'FPD' => 1000000]);
        $user = $this->regularUser();

        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('SED'))->assertSessionHas('success');
        // Jenis lain di departemen yang sama boleh
        $this->actingAs($user)->post(route('user.vouchers.store'), $this->electricPayload('SED'))->assertSessionHas('success');
        // Jenis yang sama di departemen yang sama ditolak
        $this->actingAs($user)->post(route('user.vouchers.store'), $this->electricPayload('SED', 200000))->assertSessionHas('error');
        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('SED'))->assertSessionHas('error');
        // Jenis yang sama di departemen lain boleh
        $this->actingAs($user)->post(route('user.vouchers.store'), $this->electricPayload('FPD'))->assertSessionHas('success');

        $this->assertSame(3, VoucherRequest::where('user_id', $user->id)->count());
    }

    public function test_validation_keeps_the_serial_from_the_request(): void
    {
        $this->activePeriod(['SED' => 3], budgets: ['SED' => 500000]);
        $user = $this->regularUser();
        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('SED', ['serial_number' => 'SED-002']));
        $this->actingAs($user)->post(route('user.vouchers.store'), $this->electricPayload('SED'));
        [$physical, $electric] = VoucherRequest::orderBy('id')->get()->all();
        $electricSerial = $electric->serial_number;
        $admin = $this->admin();

        // Tidak ada nomor yang perlu dipilih Admin
        $this->actingAs($admin)
            ->get(route('admin.voucher-requests.index'))
            ->assertInertia(fn (Assert $page) => $page->where('availableSerials', []));

        $this->actingAs($admin)->post(route('admin.voucher-requests.validate', $physical), ['serial_number' => 'SED-001'])->assertSessionHas('success');
        $this->actingAs($admin)->post(route('admin.voucher-requests.validate', $electric))->assertSessionHas('success');

        $this->assertSame(['on_progress', 'SED-002'], [$physical->fresh()->status, $physical->fresh()->serial_number]);
        $this->assertSame(['on_progress', $electricSerial], [$electric->fresh()->status, $electric->fresh()->serial_number]);
    }

    /** Request Pending dari sebelum nomor seri ditentukan saat submit. */
    public function test_unnumbered_physical_request_gets_serial_on_validation(): void
    {
        $period = $this->activePeriod(['SED' => 3, 'FPD' => 1]);
        $first = $this->makeVoucherRequest($this->regularUser(), $period, 'SED');
        $second = $this->makeVoucherRequest($this->regularUser(), $period, 'SED');
        $admin = $this->admin();
        $validate = fn (VoucherRequest $r, ?string $serial) => $this->actingAs($admin)
            ->post(route('admin.voucher-requests.validate', $r), ['serial_number' => $serial]);

        // Nomor yang tidak disediakan, atau milik departemen lain, ditolak
        $validate($first, 'BEBAS-1')->assertSessionHasErrors('serial_number');
        $validate($first, 'FPD-001')->assertSessionHasErrors('serial_number');
        $this->assertSame('pending', $first->fresh()->status);

        $validate($first, ' sed-001 ')->assertSessionHas('success');
        $this->assertSame('SED-001', $first->fresh()->serial_number);

        // Nomor yang sudah dipakai ditolak dan tidak ditawarkan lagi
        $validate($second, 'SED-001')->assertSessionHasErrors('serial_number');
        $this->actingAs($admin)
            ->get(route('admin.voucher-requests.index'))
            ->assertInertia(fn (Assert $page) => $page->where('availableSerials', [$second->id => ['SED-002', 'SED-003']]));

        // Tanpa pilihan: nomor tersedia yang pertama
        $validate($second, null)->assertSessionHas('success');
        $this->assertSame('SED-002', $second->fresh()->serial_number);
    }

    public function test_unnumbered_physical_request_cannot_be_validated_without_available_serial(): void
    {
        $period = $this->activePeriod([]);
        $period->quotas()->create(['department_id' => $this->dept('SED')->id, 'quota' => 5]);
        $request = $this->makeVoucherRequest($this->regularUser(), $period, 'SED');

        $this->actingAs($this->admin())
            ->post(route('admin.voucher-requests.validate', $request))
            ->assertSessionHasErrors('serial_number');

        $this->assertSame('pending', $request->fresh()->status);
    }

    public function test_unnumbered_electric_request_gets_generated_serial_on_validation(): void
    {
        $period = $this->activePeriod([], budgets: ['SED' => 500000]);
        $request = $this->makeElectricRequest($this->regularUser(), $period, 'SED', 100000);

        $this->actingAs($this->admin())->post(route('admin.voucher-requests.validate', $request))->assertSessionHas('success');

        $this->assertSame(sprintf('EV-%s-%06d', now()->format('Ym'), $request->id), $request->fresh()->serial_number);
    }

    public function test_electric_completion_uses_denomination_as_nominal(): void
    {
        Storage::fake('local');
        $period = $this->activePeriod([], budgets: ['SED' => 1000000]);
        $owner = $this->regularUser();
        $request = $this->makeElectricRequest($owner, $period, 'SED', 300000, VoucherRequest::STATUS_ON_PROGRESS, ['serial_number' => 'EV-1']);

        $this->actingAs($owner)
            ->post(route('user.vouchers.complete', $request), [
                'nominal' => 999999,
                'hull_number' => 'BB 1',
                'driver_name' => 'Budi',
                'photo' => UploadedFile::fake()->image('struk.jpg'),
            ])
            ->assertSessionHasNoErrors()
            ->assertSessionHas('success');

        $fresh = $request->fresh();
        $this->assertSame('done', $fresh->status);
        $this->assertSame(300000, $fresh->nominal);
    }

    public function test_requests_page_can_search_serial_and_filter_type(): void
    {
        $period = $this->activePeriod(['SED' => 5], budgets: ['SED' => 1000000]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_ON_PROGRESS, ['serial_number' => 'FIS-777']);
        $this->makeElectricRequest($this->regularUser(), $period, 'SED', 100000, VoucherRequest::STATUS_ON_PROGRESS, ['serial_number' => 'EV-202612-000002']);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED');

        $admin = $this->admin();

        $this->actingAs($admin)
            ->get(route('admin.voucher-requests.index', ['search' => 'fis-7']))
            ->assertInertia(fn (Assert $page) => $page
                ->has('requests.data', 1)
                ->where('requests.data.0.serial_number', 'FIS-777')
                ->where('requests.data.0.type', 'physical'));

        $this->actingAs($admin)
            ->get(route('admin.voucher-requests.index', ['type' => 'electric']))
            ->assertInertia(fn (Assert $page) => $page
                ->has('requests.data', 1)
                ->where('requests.data.0.type_label', 'Elektrik')
                ->where('requests.data.0.denomination', 100000)
                ->where('filters.type', 'electric'));
    }

    public function test_admin_manages_denominations(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('admin.voucher-denominations.store'), ['amount' => 50000, 'is_active' => true])
            ->assertSessionHasNoErrors();

        $this->actingAs($admin)
            ->post(route('admin.voucher-denominations.store'), ['amount' => 100000, 'is_active' => true])
            ->assertSessionHasErrors('amount');

        $denomination = VoucherDenomination::where('amount', 200000)->firstOrFail();
        $this->actingAs($admin)
            ->put(route('admin.voucher-denominations.update', $denomination), ['amount' => 200000, 'is_active' => false])
            ->assertSessionHasNoErrors();

        $this->assertSame([50000, 100000, 300000], VoucherDenomination::activeAmounts());

        $this->actingAs($admin)->delete(route('admin.voucher-denominations.destroy', $denomination))->assertSessionHas('success');
        $this->assertModelMissing($denomination);

        $this->actingAs($admin)
            ->get(route('admin.voucher-denominations.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Vouchers/Denominations')
                ->has('denominations', 3));
    }

    public function test_only_admin_manages_denominations(): void
    {
        $this->actingAs($this->subAdmin(['SED']))
            ->post(route('admin.voucher-denominations.store'), ['amount' => 50000, 'is_active' => true])
            ->assertRedirect();

        $this->assertFalse(VoucherDenomination::where('amount', 50000)->exists());
    }
}
