<?php

namespace Tests\Feature;

use App\Models\VoucherRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Concerns\CreatesVoucherData;
use Tests\TestCase;

class VoucherReportTest extends TestCase
{
    use CreatesVoucherData;
    use RefreshDatabase;

    private function seedUsage(): void
    {
        $period = $this->activePeriod(['SED' => 5, 'FPD' => 3]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_PENDING);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_ON_PROGRESS);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_DONE);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_CANCELLED);
        $this->makeVoucherRequest($this->regularUser(), $period, 'FPD', VoucherRequest::STATUS_DONE);
    }

    public function test_admin_sees_usage_and_remaining_for_all_departments(): void
    {
        $this->seedUsage();

        $this->actingAs($this->admin())
            ->get(route('admin.voucher-report'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Vouchers/Report')
                ->has('summary', 2)
                ->where('summary.0.code', 'FPD')
                ->where('summary.0.used', 1)
                ->where('summary.0.remaining', 2)
                ->where('summary.1.code', 'SED')
                ->where('summary.1.pending', 1)
                ->where('summary.1.on_progress', 1)
                ->where('summary.1.done', 1)
                ->where('summary.1.used', 3)
                ->where('summary.1.remaining', 2)
                ->where('totals.quota', 8)
                ->where('totals.used', 4)
                ->where('totals.remaining', 4)
                ->has('details.data', 5));
    }

    public function test_sub_admin_sees_only_own_departments(): void
    {
        $this->seedUsage();

        $this->actingAs($this->subAdmin(['FPD']))
            ->get(route('admin.voucher-report'))
            ->assertInertia(fn (Assert $page) => $page
                ->has('summary', 1)
                ->where('summary.0.code', 'FPD')
                ->where('totals.quota', 3)
                ->has('details.data', 1)
                ->has('departments', 1));
    }

    public function test_sub_admin_cannot_widen_scope_with_department_filter(): void
    {
        $this->seedUsage();

        $this->actingAs($this->subAdmin(['FPD']))
            ->get(route('admin.voucher-report', ['department_id' => $this->dept('SED')->id]))
            ->assertInertia(fn (Assert $page) => $page
                ->has('summary', 0)
                ->has('details.data', 0));
    }

    public function test_report_filters_by_period_department_and_status(): void
    {
        $this->seedUsage();
        $old = $this->periodBetween(now()->subMonths(2)->startOfMonth()->toDateString(), now()->subMonths(2)->endOfMonth()->toDateString(), ['SED' => 9], 'Lama');
        $this->makeVoucherRequest($this->regularUser(), $old, 'SED', VoucherRequest::STATUS_DONE);

        $admin = $this->admin();

        $this->actingAs($admin)
            ->get(route('admin.voucher-report', ['period_id' => $old->id]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('period.name', 'Lama')
                ->where('totals.quota', 9)
                ->has('details.data', 1));

        $this->actingAs($admin)
            ->get(route('admin.voucher-report', ['department_id' => $this->dept('SED')->id, 'status' => 'done']))
            ->assertInertia(fn (Assert $page) => $page
                ->has('summary', 1)
                ->has('details.data', 1)
                ->where('details.data.0.status', 'done'));
    }

    public function test_csv_export_is_scoped(): void
    {
        $this->seedUsage();

        $adminCsv = $this->actingAs($this->admin())
            ->get(route('admin.voucher-report', ['export' => '1']))
            ->assertOk()
            ->assertHeader('content-type', 'text/csv; charset=UTF-8')
            ->streamedContent();

        $this->assertStringContainsString('Nomor Lambung', $adminCsv);
        $this->assertSame(6, count(array_filter(explode("\n", trim($adminCsv)))));

        $subAdminCsv = $this->actingAs($this->subAdmin(['FPD']))
            ->get(route('admin.voucher-report', ['export' => '1']))
            ->streamedContent();

        $lines = array_values(array_filter(explode("\n", trim($subAdminCsv))));
        $this->assertCount(2, $lines);
        $this->assertStringContainsString('FPD', $lines[1]);
    }
}
