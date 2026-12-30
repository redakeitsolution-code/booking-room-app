<?php

namespace Tests\Feature;

use App\Models\Setting;
use App\Models\VoucherRequest;
use App\Support\VoucherReportCards;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use PhpOffice\PhpSpreadsheet\IOFactory;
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
                ->where('summary.0.physical_used', 1)
                ->where('summary.0.physical_remaining', 2)
                ->where('summary.1.code', 'SED')
                ->where('summary.1.physical_pending', 1)
                ->where('summary.1.physical_on_progress', 1)
                ->where('summary.1.physical_done', 1)
                ->where('summary.1.physical_used', 3)
                ->where('summary.1.physical_remaining', 2)
                ->where('summary.1.cancelled', 1)
                ->where('totals.physical_quota', 8)
                ->where('totals.physical_used', 4)
                ->where('totals.physical_remaining', 4)
                ->where('totals.request_count', 4)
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
                ->where('totals.physical_quota', 3)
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
        $old = $this->periodStarting(now()->subMonths(2)->startOfMonth()->toDateString(), ['SED' => 9], 'Lama');
        $this->makeVoucherRequest($this->regularUser(), $old, 'SED', VoucherRequest::STATUS_DONE);

        $admin = $this->admin();

        $this->actingAs($admin)
            ->get(route('admin.voucher-report', ['period_id' => $old->id]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('period.name', 'Lama')
                ->where('totals.physical_quota', 9)
                ->has('details.data', 1));

        $this->actingAs($admin)
            ->get(route('admin.voucher-report', ['department_id' => $this->dept('SED')->id, 'status' => 'done']))
            ->assertInertia(fn (Assert $page) => $page
                ->has('summary', 1)
                ->has('details.data', 1)
                ->where('details.data.0.status', 'done'));
    }

    public function test_report_combines_physical_and_electric_with_nominal_and_analytics(): void
    {
        $period = $this->activePeriod(['SED' => 4], budgets: ['SED' => 1000000, 'FPD' => 500000]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_DONE, ['nominal' => 150000]);
        $this->makeElectricRequest($this->regularUser(), $period, 'SED', 300000, VoucherRequest::STATUS_DONE, ['nominal' => 300000]);
        $this->makeElectricRequest($this->regularUser(), $period, 'SED', 200000, VoucherRequest::STATUS_PENDING);
        $this->makeElectricRequest($this->regularUser(), $period, 'FPD', 100000, VoucherRequest::STATUS_CANCELLED);

        $this->actingAs($this->admin())
            ->get(route('admin.voucher-report'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('summary.1.code', 'SED')
                ->where('summary.1.physical_used', 1)
                ->where('summary.1.physical_remaining', 3)
                ->where('summary.1.electric_used', 500000)
                ->where('summary.1.electric_done', 300000)
                ->where('summary.1.electric_pending', 200000)
                ->where('summary.1.electric_remaining', 500000)
                ->where('summary.1.total_nominal', 450000)
                ->where('summary.0.code', 'FPD')
                ->where('summary.0.electric_remaining', 500000)
                ->where('summary.0.cancelled', 1)
                ->where('totals.electric_budget', 1500000)
                ->where('totals.total_nominal', 450000)
                ->where('totals.request_count', 3)
                ->where('analytics.physical_usage_rate', 25)
                ->where('analytics.avg_nominal', 225000)
                ->where('analytics.top_department.code', 'SED')
                ->has('cards.catalog')
                ->where('cards.enabled', VoucherReportCards::keys()));

        $this->actingAs($this->admin())
            ->get(route('admin.voucher-report', ['type' => 'electric']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('totals.physical_quota', 0)
                ->where('totals.electric_budget', 1500000)
                ->where('totals.total_nominal', 300000)
                ->has('details.data', 3));
    }

    public function test_report_filters_by_voucher_date_range_and_all_periods(): void
    {
        $old = $this->periodStarting(now()->subMonths(2)->startOfMonth()->toDateString(), ['SED' => 5], 'Lama');
        $current = $this->activePeriod(['SED' => 5]);
        $this->makeVoucherRequest($this->regularUser(), $old, 'SED', VoucherRequest::STATUS_DONE, ['usage_date' => now()->subMonths(2)->startOfMonth()->toDateString()]);
        $this->makeVoucherRequest($this->regularUser(), $current, 'SED', VoucherRequest::STATUS_DONE, ['usage_date' => now()->toDateString()]);
        $this->makeVoucherRequest($this->regularUser(), $current, 'SED', VoucherRequest::STATUS_PENDING, ['usage_date' => now()->addDays(10)->toDateString()]);

        $admin = $this->admin();

        // Semua periode: jatah dua periode digabung
        $this->actingAs($admin)
            ->get(route('admin.voucher-report', ['period_id' => 'all']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('allPeriods', true)
                ->where('totals.physical_quota', 10)
                ->has('details.data', 3));

        // Rentang tanggal voucher: hanya request di dalam rentang yang dihitung,
        // tapi sisa tetap dihitung dari seluruh periode.
        $this->actingAs($admin)
            ->get(route('admin.voucher-report', [
                'period_id' => $current->id,
                'date_from' => now()->subDay()->toDateString(),
                'date_to' => now()->addDay()->toDateString(),
            ]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.date_from', now()->subDay()->toDateString())
                ->where('totals.physical_used', 1)
                ->where('totals.physical_remaining', 3)
                ->has('details.data', 1));
    }

    public function test_report_details_are_paginated_with_selectable_page_size(): void
    {
        $period = $this->activePeriod(['SED' => 30]);
        foreach (range(1, 12) as $i) {
            $this->makeVoucherRequest($this->regularUser(), $period, 'SED');
        }

        $this->actingAs($this->admin())
            ->get(route('admin.voucher-report', ['per_page' => 10, 'page' => 2]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.per_page', '10')
                ->where('details.current_page', 2)
                ->where('details.from', 11)
                ->has('details.data', 2));
    }

    public function test_admin_configures_visible_cards_and_sub_admin_cannot(): void
    {
        $this->seedUsage();

        $this->actingAs($this->subAdmin(['SED']))
            ->put(route('admin.voucher-report.cards'), ['cards' => ['done']])
            ->assertRedirect();
        $this->assertNull(Setting::getValue(VoucherReportCards::SETTING_KEY));

        $this->actingAs($this->admin())
            ->put(route('admin.voucher-report.cards'), ['cards' => ['total_nominal', 'physical_quota', 'unknown']])
            ->assertSessionHasErrors('cards.2');

        $this->actingAs($this->admin())
            ->put(route('admin.voucher-report.cards'), ['cards' => ['total_nominal', 'physical_quota']])
            ->assertSessionHasNoErrors();

        // Urutan mengikuti katalog
        $this->actingAs($this->subAdmin(['SED']))
            ->get(route('admin.voucher-report'))
            ->assertInertia(fn (Assert $page) => $page->where('cards.enabled', ['physical_quota', 'total_nominal']));

        $this->actingAs($this->admin())
            ->put(route('admin.voucher-report.cards'), ['cards' => []])
            ->assertSessionHasNoErrors();
        $this->assertSame([], VoucherReportCards::enabled());
    }

    public function test_excel_export_is_scoped_and_includes_photo_link(): void
    {
        $this->seedUsage();
        $period = \App\Models\VoucherPeriod::current();
        $withPhoto = $this->makeVoucherRequest($this->regularUser(), $period, 'FPD', VoucherRequest::STATUS_DONE, [
            'serial_numbers' => ['00123', '00124'],
            'nominal' => 150000,
            'photo_path' => 'voucher-photos/2026/12/foto.jpg',
        ]);

        $response = $this->actingAs($this->admin())
            ->get(route('admin.voucher-report', ['export' => '1']))
            ->assertOk()
            ->assertHeader('content-type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

        $book = $this->readXlsx($response->streamedContent());
        $summary = $book->getSheetByName('Ringkasan');
        $details = $book->getSheetByName('Rincian');

        $this->assertNotNull($summary);
        $this->assertSame('Jumlah Lembar', $details->getCell('M1')->getValue());
        $this->assertSame('Nominal Elektrik', $details->getCell('N1')->getValue());
        $this->assertSame('Nomor Seri / Nomor Request', $details->getCell('O1')->getValue());
        $this->assertSame('Link Foto', $details->getCell('X1')->getValue());
        $this->assertSame(8, $details->getHighestDataRow()); // header + 5 request 1 lembar + 1 request 2 lembar

        // Satu baris per lembar. Request lama: nominal total hanya di lembar pertama.
        $rows = array_values(array_filter(range(2, 8), fn (int $row) => (int) $details->getCell("B{$row}")->getValue() === $withPhoto->id));
        $this->assertCount(2, $rows);
        foreach ([['00123', 150000], ['00124', null]] as $i => [$serial, $nominal]) {
            $this->assertSame(1, (int) $details->getCell("M{$rows[$i]}")->getValue());
            $this->assertSame($serial, $details->getCell("O{$rows[$i]}")->getValue());
            $this->assertEquals($nominal, $details->getCell("S{$rows[$i]}")->getValue());
            $this->assertSame(route('user.vouchers.photo', $withPhoto), $details->getCell("X{$rows[$i]}")->getHyperlink()->getUrl());
        }

        $subAdminBook = $this->readXlsx(
            $this->actingAs($this->subAdmin(['FPD']))->get(route('admin.voucher-report', ['export' => '1']))->streamedContent()
        );
        $this->assertSame(4, $subAdminBook->getSheetByName('Rincian')->getHighestDataRow()); // header + 1 lembar + 2 lembar FPD
    }

    public function test_trend_fills_empty_days_and_matches_totals(): void
    {
        $period = $this->activePeriod(['SED' => 9, 'FPD' => 9], budgets: ['SED' => 1000000]);
        $day = fn (int $offset) => now()->addDays($offset)->toDateString();
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_DONE, ['usage_date' => $day(0), 'nominal' => 150000]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'FPD', VoucherRequest::STATUS_PENDING, ['usage_date' => $day(0)]);
        $this->makeElectricRequest($this->regularUser(), $period, 'SED', 200000, VoucherRequest::STATUS_DONE, ['usage_date' => $day(2), 'nominal' => 200000]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_CANCELLED, ['usage_date' => $day(5)]);

        $this->actingAs($this->admin())
            ->get(route('admin.voucher-report'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('trend.granularity', 'day')
                ->has('trend.points', 3) // request Cancel tidak memperpanjang grafik
                ->where('trend.points.0', ['date' => $day(0), 'physical_count' => 2, 'electric_count' => 0, 'physical_nominal' => 150000, 'electric_nominal' => 0])
                ->where('trend.points.1', ['date' => $day(1), 'physical_count' => 0, 'electric_count' => 0, 'physical_nominal' => 0, 'electric_nominal' => 0])
                ->where('trend.points.2.electric_count', 1)
                ->where('trend.points.2.electric_nominal', 200000)
                ->where('totals.request_count', 3)
                ->where('totals.total_nominal', 350000));

        // Sub Admin hanya melihat tren departemennya
        $this->actingAs($this->subAdmin(['FPD']))
            ->get(route('admin.voucher-report'))
            ->assertInertia(fn (Assert $page) => $page
                ->has('trend.points', 1)
                ->where('trend.points.0.physical_count', 1));
    }

    public function test_trend_is_grouped_by_month_for_long_ranges(): void
    {
        $start = now()->startOfMonth()->subMonths(4);
        $period = $this->periodStarting($start->toDateString(), ['SED' => 9]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_DONE, ['usage_date' => $start->copy()->addDays(19)->toDateString()]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_DONE, ['usage_date' => $start->copy()->addDays(27)->toDateString()]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_PENDING, ['usage_date' => now()->startOfMonth()->toDateString()]);

        $this->actingAs($this->admin())
            ->get(route('admin.voucher-report', ['period_id' => 'all']))
            ->assertInertia(fn (Assert $page) => $page
                ->where('trend.granularity', 'month')
                ->has('trend.points', 5)
                ->where('trend.points.0.date', $start->toDateString())
                ->where('trend.points.0.physical_count', 2)
                ->where('trend.points.4.physical_count', 1));
    }

    public function test_details_export_contains_only_filtered_request_details(): void
    {
        $this->seedUsage();
        $admin = $this->admin();

        $response = $this->actingAs($admin)
            ->get(route('admin.voucher-report', ['export' => 'details', 'per_page' => 10]))
            ->assertOk()
            ->assertHeader('content-type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        $this->assertStringContainsString('rincian-request-voucher-periode-aktif-', $response->headers->get('content-disposition'));

        $book = $this->readXlsx($response->streamedContent());
        $this->assertSame(['Rincian'], $book->getSheetNames());
        $this->assertSame(6, $book->getSheetByName('Rincian')->getHighestDataRow()); // header + 5 request

        // Mengikuti filter yang aktif
        $filtered = $this->readXlsx($this->actingAs($admin)
            ->get(route('admin.voucher-report', ['export' => 'details', 'department_id' => $this->dept('SED')->id, 'status' => 'done']))
            ->streamedContent())->getSheetByName('Rincian');
        $this->assertSame(2, $filtered->getHighestDataRow());
        $this->assertSame('SED', $filtered->getCell('E2')->getValue());
        $this->assertSame('Done', $filtered->getCell('P2')->getValue());

        // Sub Admin tetap dibatasi ke departemennya, walau meminta departemen lain
        $subAdmin = $this->subAdmin(['FPD']);
        $scoped = $this->readXlsx($this->actingAs($subAdmin)
            ->get(route('admin.voucher-report', ['export' => 'details']))
            ->streamedContent())->getSheetByName('Rincian');
        $this->assertSame(2, $scoped->getHighestDataRow());
        $this->assertSame('FPD', $scoped->getCell('E2')->getValue());

        $other = $this->readXlsx($this->actingAs($subAdmin)
            ->get(route('admin.voucher-report', ['export' => 'details', 'department_id' => $this->dept('SED')->id]))
            ->streamedContent())->getSheetByName('Rincian');
        $this->assertSame(1, $other->getHighestDataRow()); // hanya header
    }

    public function test_details_export_keeps_user_input_as_text_not_formula(): void
    {
        $period = $this->activePeriod(['SED' => 5]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_DONE, [
            'location_from' => '=HYPERLINK("http://contoh.test","klik")',
            'location_to' => '=rusak(',
            'hull_number' => '1E5',
        ]);

        $sheet = $this->readXlsx($this->actingAs($this->admin())
            ->get(route('admin.voucher-report', ['export' => 'details']))
            ->streamedContent())->getSheetByName('Rincian');

        $this->assertSame('s', $sheet->getCell('K2')->getDataType());
        $this->assertSame('=HYPERLINK("http://contoh.test","klik")', $sheet->getCell('K2')->getValue());
        $this->assertSame('=rusak(', $sheet->getCell('L2')->getValue());
        $this->assertSame('1E5', $sheet->getCell('T2')->getValue());
    }

    /** Satu request Fisik bisa beberapa lembar: kuota dihitung per lembar, request tetap 1. */
    public function test_report_counts_physical_sheets_not_requests(): void
    {
        $period = $this->activePeriod(['SED' => 10], budgets: ['SED' => 1000000]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', attributes: ['serial_numbers' => ['SED-001', 'SED-002', 'SED-003']]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_DONE, ['serial_number' => 'SED-004', 'nominal' => 50000]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', VoucherRequest::STATUS_CANCELLED, ['serial_numbers' => ['SED-005', 'SED-006']]);
        $this->makeElectricRequest($this->regularUser(), $period, 'SED', 125000);

        $this->actingAs($this->admin())
            ->get(route('admin.voucher-report'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('summary.0.physical_pending', 3)
                ->where('summary.0.physical_done', 1)
                ->where('summary.0.physical_used', 4)
                ->where('summary.0.physical_remaining', 6)
                ->where('summary.0.electric_used', 125000)
                ->where('summary.0.request_count', 3)
                ->where('summary.0.cancelled', 1));

        $this->actingAs($this->admin())
            ->get(route('admin.voucher-periods.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('periods.0.quotas.0.used', 4)
                ->where('periods.0.quotas.0.pending', 3)
                ->where('periods.0.quotas.0.remaining', 6)
                ->where('periods.0.quotas.0.used_serials', ['SED-001', 'SED-002', 'SED-003', 'SED-004']));
    }

    private function readXlsx(string $content): \PhpOffice\PhpSpreadsheet\Spreadsheet
    {
        $path = tempnam(sys_get_temp_dir(), 'voucher-xlsx');
        file_put_contents($path, $content);

        try {
            return IOFactory::createReader('Xlsx')->load($path);
        } finally {
            @unlink($path);
        }
    }
}
