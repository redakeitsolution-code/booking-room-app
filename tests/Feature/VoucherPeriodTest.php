<?php

namespace Tests\Feature;

use App\Models\VoucherPeriod;
use App\Models\VoucherRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Concerns\CreatesVoucherData;
use Tests\TestCase;

class VoucherPeriodTest extends TestCase
{
    use CreatesVoucherData;
    use RefreshDatabase;

    private function payload(array $overrides = []): array
    {
        return [
            'name' => 'Januari 2027',
            'start_date' => '2027-01-01',
            'end_date' => '2027-01-31',
            'quotas' => [
                ['department_id' => $this->dept('SED')->id, 'quota' => 20],
                ['department_id' => $this->dept('FPD')->id, 'quota' => 15],
                ['department_id' => $this->dept('PPC')->id, 'quota' => 0],
            ],
            ...$overrides,
        ];
    }

    public function test_admin_can_create_period_with_quotas_per_department(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('admin.voucher-periods.store'), $this->payload())
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('admin.voucher-periods.index'));

        $period = VoucherPeriod::where('name', 'Januari 2027')->firstOrFail();

        $this->assertSame($admin->id, (int) $period->created_by);
        // Kuota 0 tidak dibuatkan baris
        $this->assertSame(2, $period->quotas()->count());
        $this->assertSame(20, $this->quotaFor($period, 'SED')->quota);
        $this->assertSame(15, $this->quotaFor($period, 'FPD')->quota);
    }

    public function test_period_list_shows_usage_per_department(): void
    {
        $period = $this->activePeriod(['SED' => 3]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_DONE);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_CANCELLED);

        $this->actingAs($this->admin())
            ->get(route('admin.voucher-periods.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Vouchers/Periods')
                ->where('periods.0.phase', 'active')
                ->where('periods.0.has_requests', true)
                ->where('periods.0.quotas.0.code', 'SED')
                ->where('periods.0.quotas.0.used', 1)
                ->where('periods.0.quotas.0.done', 1)
                ->where('periods.0.quotas.0.remaining', 2));
    }

    public function test_periods_cannot_overlap(): void
    {
        $this->periodBetween('2027-01-10', '2027-02-10', ['SED' => 1], 'Lama');

        $this->actingAs($this->admin())
            ->post(route('admin.voucher-periods.store'), $this->payload())
            ->assertSessionHasErrors('start_date');

        $this->assertSame(1, VoucherPeriod::count());
    }

    public function test_period_dates_and_quotas_are_validated(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('admin.voucher-periods.store'), $this->payload(['end_date' => '2026-12-31']))
            ->assertSessionHasErrors('end_date');

        $this->actingAs($admin)
            ->post(route('admin.voucher-periods.store'), $this->payload([
                'quotas' => [['department_id' => $this->dept('SED')->id, 'quota' => 0]],
            ]))
            ->assertSessionHasErrors('quotas');

        $this->actingAs($admin)
            ->post(route('admin.voucher-periods.store'), $this->payload([
                'quotas' => [['department_id' => $this->dept('SED')->id, 'quota' => -1]],
            ]))
            ->assertSessionHasErrors('quotas.0.quota');
    }

    public function test_quota_cannot_be_lowered_below_used(): void
    {
        $period = $this->activePeriod(['SED' => 3]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED');
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_ON_PROGRESS);

        $this->actingAs($this->admin())
            ->put(route('admin.voucher-periods.update', $period), [
                'name' => 'Diubah',
                'start_date' => $period->start_date->toDateString(),
                'end_date' => $period->end_date->toDateString(),
                'quotas' => [['department_id' => $this->dept('SED')->id, 'quota' => 1]],
            ])
            ->assertSessionHasErrors('quotas.0.quota');

        // Seluruh perubahan dibatalkan, termasuk nama
        $this->assertSame(3, $this->quotaFor($period, 'SED')->quota);
        $this->assertSame('Periode Aktif', $period->fresh()->name);
    }

    public function test_admin_can_top_up_add_and_remove_unused_quotas(): void
    {
        $period = $this->activePeriod(['SED' => 2, 'FPD' => 1]);

        $this->actingAs($this->admin())
            ->put(route('admin.voucher-periods.update', $period), [
                'name' => $period->name,
                'start_date' => $period->start_date->toDateString(),
                'end_date' => $period->end_date->toDateString(),
                'quotas' => [
                    ['department_id' => $this->dept('SED')->id, 'quota' => 5],
                    ['department_id' => $this->dept('FPD')->id, 'quota' => 0],
                    ['department_id' => $this->dept('BCS')->id, 'quota' => 4],
                ],
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame(5, $this->quotaFor($period, 'SED')->quota);
        $this->assertSame(4, $this->quotaFor($period, 'BCS')->quota);
        $this->assertFalse($period->quotas()->where('department_id', $this->dept('FPD')->id)->exists());
    }

    public function test_period_with_requests_cannot_be_deleted(): void
    {
        $period = $this->activePeriod();
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_CANCELLED);

        $this->actingAs($this->admin())
            ->delete(route('admin.voucher-periods.destroy', $period))
            ->assertSessionHas('error');

        $this->assertModelExists($period);
    }

    public function test_empty_period_can_be_deleted(): void
    {
        $period = $this->activePeriod();

        $this->actingAs($this->admin())
            ->delete(route('admin.voucher-periods.destroy', $period))
            ->assertSessionHas('success');

        $this->assertModelMissing($period);
        $this->assertDatabaseCount('voucher_quotas', 0);
    }

    public function test_department_with_quota_cannot_be_deleted(): void
    {
        $this->activePeriod(['BCS' => 1]);

        $this->actingAs($this->admin())
            ->delete(route('admin.departments.destroy', $this->dept('BCS')))
            ->assertSessionHas('error');

        $this->assertModelExists($this->dept('BCS'));
    }
}
