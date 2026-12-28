<?php

namespace Tests\Feature;

use App\Models\VoucherPeriod;
use App\Models\VoucherRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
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
            'quotas' => [
                $this->quotaRow('SED', [' sed-001 ', 'SED-002', ''], 500000),
                $this->quotaRow('FPD', ['FPD-001']),
                $this->quotaRow('PPC'),
                $this->quotaRow('BCS', [], '200000'),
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
        // Departemen tanpa nomor seri dan budget tidak dibuatkan baris
        $this->assertSame(3, $period->quotas()->count());
        // Kuota = banyaknya nomor Fisik, budget Elektrik sesuai isian Admin
        $this->assertSame(2, $this->quotaFor($period, 'SED')->quota);
        $this->assertSame(500000, $this->quotaFor($period, 'SED')->electric_budget);
        $this->assertSame(1, $this->quotaFor($period, 'FPD')->quota);
        $this->assertSame(0, $this->quotaFor($period, 'BCS')->quota);
        $this->assertSame(200000, $this->quotaFor($period, 'BCS')->electric_budget);
        $this->assertSame(
            ['SED-001', 'SED-002'],
            $this->quotaFor($period, 'SED')->serials()->orderBy('id')->pluck('serial_number')->all(),
        );
    }

    /** Banyaknya nomor seri per departemen tidak dibatasi (dulu maksimal 1000). */
    public function test_period_accepts_more_than_a_thousand_serials_per_department(): void
    {
        $numbers = array_map(fn (int $n) => sprintf('SED-%05d', $n), range(1, 2500));

        $this->actingAs($this->admin())
            ->post(route('admin.voucher-periods.store'), $this->payload(['quotas' => [$this->quotaRow('SED', $numbers)]]))
            ->assertSessionHasNoErrors();

        $quota = $this->quotaFor(VoucherPeriod::where('name', 'Januari 2027')->firstOrFail(), 'SED');
        $this->assertSame(2500, $quota->quota);
        $this->assertSame(2500, $quota->serials()->count());
    }

    public function test_period_list_shows_usage_per_department(): void
    {
        $period = $this->activePeriod(['SED' => 3]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_DONE, ['serial_number' => 'SED-002']);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_CANCELLED, ['serial_number' => 'SED-003']);

        $this->actingAs($this->admin())
            ->get(route('admin.voucher-periods.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Vouchers/Periods')
                ->where('periods.0.phase', 'active')
                ->where('periods.0.has_requests', true)
                ->where('periods.0.quotas.0.code', 'SED')
                ->where('periods.0.quotas.0.used', 1)
                ->where('periods.0.quotas.0.done', 1)
                ->where('periods.0.quotas.0.remaining', 2)
                ->where('periods.0.quotas.0.serials', ['SED-001', 'SED-002', 'SED-003'])
                ->where('periods.0.quotas.0.used_serials', ['SED-002']));
    }

    public function test_period_start_date_must_be_unique(): void
    {
        $this->periodStarting('2027-01-01', ['SED' => 1], 'Lama');

        $this->actingAs($this->admin())
            ->post(route('admin.voucher-periods.store'), $this->payload())
            ->assertSessionHasErrors('start_date');

        $this->assertSame(1, VoucherPeriod::count());
    }

    public function test_period_runs_until_the_next_period_starts(): void
    {
        $old = $this->periodStarting(now()->subMonth()->toDateString(), ['SED' => 1], 'Lama');
        $current = $this->periodStarting(now()->subDays(2)->toDateString(), ['SED' => 1], 'Sekarang');
        $next = $this->periodStarting(now()->addDays(5)->toDateString(), ['SED' => 1], 'Nanti');

        $this->assertSame($current->id, VoucherPeriod::current()->id);
        $this->assertSame(now()->subDays(3)->toDateString(), $old->endDate()->toDateString());
        $this->assertSame(now()->addDays(4)->toDateString(), $current->endDate()->toDateString());
        $this->assertNull($next->endDate());

        $this->actingAs($this->admin())
            ->get(route('admin.voucher-periods.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('periods.0.name', 'Nanti')
                ->where('periods.0.phase', 'upcoming')
                ->where('periods.0.end_date', null)
                ->where('periods.1.phase', 'active')
                ->where('periods.1.end_date', now()->addDays(4)->toDateString())
                ->where('periods.2.phase', 'ended'));
    }

    public function test_period_dates_and_quotas_are_validated(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('admin.voucher-periods.store'), $this->payload(['start_date' => '']))
            ->assertSessionHasErrors('start_date');

        $errorFor = fn (array $quotas) => $this->actingAs($admin)
            ->post(route('admin.voucher-periods.store'), $this->payload(['quotas' => $quotas]));

        $errorFor([$this->quotaRow('SED')])->assertSessionHasErrors('quotas');
        // Nomor dobel, walau beda huruf besar/kecil dan beda departemen
        $errorFor([$this->quotaRow('SED', ['A-1']), $this->quotaRow('FPD', ['a-1'])])->assertSessionHasErrors('quotas.1.numbers');
        $errorFor([$this->quotaRow('SED', ['A-1', 'A-1'])])->assertSessionHasErrors('quotas.0.numbers');
        $errorFor([$this->quotaRow('SED', [str_repeat('9', 51)])])->assertSessionHasErrors('quotas.0.numbers');
        $errorFor([$this->quotaRow('SED', [], -1)])->assertSessionHasErrors('quotas.0.electric_budget');
        $errorFor([$this->quotaRow('SED', [], '1.5jt')])->assertSessionHasErrors('quotas.0.electric_budget');

        $this->assertSame(0, VoucherPeriod::count());
    }

    private function update(VoucherPeriod $period, array $quotas, ?string $name = null): TestResponse
    {
        return $this->actingAs($this->admin())->put(route('admin.voucher-periods.update', $period), [
            'name' => $name ?? $period->name,
            'start_date' => $period->start_date->toDateString(),
            'quotas' => $quotas,
        ]);
    }

    public function test_used_serials_cannot_be_removed_or_moved(): void
    {
        $period = $this->activePeriod(['SED' => 3]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_ON_PROGRESS, ['serial_number' => 'SED-002']);

        $this->update($period, [$this->quotaRow('SED', ['SED-001', 'SED-003'])], 'Diubah')->assertSessionHasErrors('quotas.0.numbers');
        $this->update($period, [$this->quotaRow('SED', ['SED-001']), $this->quotaRow('FPD', ['SED-002'])])->assertSessionHasErrors('quotas.0.numbers');

        // Seluruh perubahan dibatalkan, termasuk nama
        $this->assertSame(3, $this->quotaFor($period, 'SED')->quota);
        $this->assertSame('Periode Aktif', $period->fresh()->name);

        // Nomor yang belum dipakai boleh dihapus atau dipindah ke departemen lain
        $this->update($period, [$this->quotaRow('SED', ['SED-002']), $this->quotaRow('FPD', ['SED-003'])])->assertSessionHasNoErrors();
        $this->assertSame(1, $this->quotaFor($period, 'SED')->quota);
        $this->assertSame(['SED-003'], $this->quotaFor($period, 'FPD')->serials()->pluck('serial_number')->all());
    }

    public function test_serial_chosen_by_pending_request_cannot_be_removed(): void
    {
        $period = $this->activePeriod(['SED' => 2]);
        $this->actingAs($this->regularUser())
            ->post(route('user.vouchers.store'), $this->submitPayload('SED', ['serial_number' => 'SED-002']))
            ->assertSessionHas('success');

        $this->update($period, [$this->quotaRow('SED', ['SED-001'])])->assertSessionHasErrors('quotas.0.numbers');
        $this->update($period, [$this->quotaRow('SED', ['SED-002'])])->assertSessionHasNoErrors();
        $this->assertSame(0, $this->quotaFor($period, 'SED')->remaining());
    }

    /** Request Pending lama belum punya nomor, tapi tetap memesan satu lembar. */
    public function test_serials_reserved_by_unnumbered_pending_requests_cannot_run_out(): void
    {
        $period = $this->activePeriod(['SED' => 3]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED');
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED');

        $this->update($period, [$this->quotaRow('SED', ['SED-001'])])->assertSessionHasErrors('quotas.0.numbers');
        $this->update($period, [$this->quotaRow('SED', ['SED-001', 'SED-002'])])->assertSessionHasNoErrors();
        $this->assertSame(2, $this->quotaFor($period, 'SED')->quota);
    }

    public function test_electric_budget_cannot_be_less_than_used(): void
    {
        $period = $this->activePeriod(['SED' => 1], budgets: ['SED' => 1000000]);
        $this->makeElectricRequest($this->regularUser(), $period, 'SED', 300000);
        $this->makeElectricRequest($this->regularUser(), $period, 'SED', 200000, VoucherRequest::STATUS_CANCELLED);

        $this->update($period, [$this->quotaRow('SED', ['SED-001'], 200000)])->assertSessionHasErrors('quotas.0.electric_budget');
        $this->update($period, [$this->quotaRow('SED', ['SED-001'])])->assertSessionHasErrors('quotas.0.electric_budget');
        $this->assertSame(1000000, $this->quotaFor($period, 'SED')->electric_budget);

        $this->update($period, [$this->quotaRow('SED', ['SED-001'], 300000)])->assertSessionHasNoErrors();
        $this->assertSame(0, $this->quotaFor($period, 'SED')->electricRemaining());
        $this->assertSame(1, $this->quotaFor($period, 'SED')->quota);
    }

    public function test_serial_used_in_another_period_is_rejected(): void
    {
        $old = $this->periodStarting(now()->subMonth()->toDateString(), ['SED' => 2], 'Lama');
        $this->makeVoucherRequest($this->regularUser(), $old, 'SED', VoucherRequest::STATUS_DONE, ['serial_number' => 'SED-001']);
        $period = $this->activePeriod(['FPD' => 1]);
        $fpd = $this->quotaRow('FPD', ['FPD-001']);

        $this->update($period, [$fpd, $this->quotaRow('SED', ['SED-001'])])->assertSessionHasErrors('quotas.1.numbers');
        // Lembar yang tidak terpakai di periode lama boleh dibagikan lagi
        $this->update($period, [$fpd, $this->quotaRow('SED', ['SED-002'])])->assertSessionHasNoErrors();
    }

    /** Jatah dari sebelum ada stok nomor seri (kuota diketik manual). */
    public function test_legacy_quota_is_kept_until_serials_are_filled(): void
    {
        $period = $this->activePeriod([]);
        $quota = $period->quotas()->create(['department_id' => $this->dept('SED')->id, 'quota' => 10, 'electric_budget' => 500000]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_DONE);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED');

        $this->actingAs($this->admin())
            ->get(route('admin.voucher-periods.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('periods.0.quotas.0.physical_missing', 9));

        $this->update($period, [$this->quotaRow('SED', [], 500000)], 'Nama Baru')->assertSessionHasNoErrors();
        $this->assertSame('Nama Baru', $period->fresh()->name);
        $this->assertSame(10, $quota->fresh()->quota);

        // 3 nomor baru + 1 request Done lama yang tidak punya nomor seri
        $this->update($period, [$this->quotaRow('SED', ['S-1', 'S-2', 'S-3'], 500000)])->assertSessionHasNoErrors();
        $this->assertSame(4, $quota->fresh()->quota);
        $this->assertSame(500000, $quota->fresh()->electric_budget);
        $this->assertSame(2, $quota->fresh()->remaining());
    }

    public function test_admin_can_top_up_add_and_remove_unused_quotas(): void
    {
        $period = $this->activePeriod(['SED' => 2, 'FPD' => 1]);

        $this->update($period, [
            $this->quotaRow('SED', $this->serials('SED', 5), 400000),
            $this->quotaRow('FPD'),
            $this->quotaRow('BCS', $this->serials('BCS', 4)),
        ])->assertSessionHasNoErrors();

        $this->assertSame(5, $this->quotaFor($period, 'SED')->quota);
        $this->assertSame(400000, $this->quotaFor($period, 'SED')->electric_budget);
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
        $this->assertDatabaseCount('voucher_serials', 0);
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
