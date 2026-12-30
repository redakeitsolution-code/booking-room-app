<?php

namespace Tests\Feature;

use App\Models\VoucherPeriod;
use App\Models\VoucherRequest;
use App\Models\VoucherSerial;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use PhpOffice\PhpSpreadsheet\IOFactory;
use Tests\Feature\Concerns\CreatesVoucherData;
use Tests\TestCase;

class VoucherPartialCancelTest extends TestCase
{
    use CreatesVoucherData;
    use RefreshDatabase;

    /**
     * Request Fisik SED, diajukan lewat form, lembar pertama hari ini, berikutnya besok dst.
     *
     * @return array{0: VoucherRequest, 1: VoucherPeriod}
     */
    private function submitSheets(int $count = 2, int $quota = 3): array
    {
        $period = $this->activePeriod(['SED' => $quota]);
        $trips = array_map(fn (int $i) => [
            'usage_date' => now()->addDays($i)->toDateString(),
            'location_from' => "Asal {$i}",
            'location_to' => "Tujuan {$i}",
        ], range(0, $count - 1));

        $this->actingAs($this->regularUser())
            ->post(route('user.vouchers.store'), [...$this->submitPayload('SED', ['serial_numbers' => $this->serials('SED', $count)]), 'trips' => $trips])
            ->assertSessionHas('success');

        return [VoucherRequest::sole(), $period];
    }

    private function availableNumbers(VoucherPeriod $period): array
    {
        $quota = $this->quotaFor($period, 'SED');

        return VoucherSerial::availableByQuota([$quota->id])[$quota->id] ?? [];
    }

    public function test_owner_cancels_one_of_two_sheets(): void
    {
        [$request, $period] = $this->submitSheets();
        [$first, $second] = $request->serials->all();

        $this->actingAs($request->user)
            ->post(route('user.vouchers.cancel', $request), ['serial_ids' => [$first->id]])
            ->assertSessionHas('success', fn (string $m) => str_contains($m, 'Sisa 1 lembar') && str_contains($m, 'SED-002'));

        $fresh = $request->fresh();
        $this->assertSame('pending', $fresh->status);
        $this->assertSame(1, $fresh->quantity);
        $this->assertSame(['SED-002'], $fresh->voucherNumbers());
        $this->assertNull($fresh->cancelled_at);

        // Tanggal & rute request mengikuti lembar pertama yang masih berlaku.
        $this->assertSame($second->usage_date->toDateString(), $fresh->usage_date->toDateString());
        $this->assertSame('Asal 1', $fresh->location_from);

        // Kuota dan nomornya kembali.
        $this->assertSame(2, $this->quotaFor($period, 'SED')->remaining());
        $this->assertSame(['SED-001', 'SED-003'], $this->availableNumbers($period));

        $this->actingAs($request->user)->get(route('user.vouchers.index'))->assertInertia(fn (Assert $page) => $page
            ->has('requests.data.0.sheets', 1)
            ->has('requests.data.0.cancelled_sheets', 1)
            ->where('requests.data.0.cancelled_sheets.0.number', 'SED-001')
            ->where('requests.data.0.cancelled_sheets.0.cancelled_by_owner', true));
    }

    public function test_remaining_sheet_can_be_validated_and_completed(): void
    {
        Storage::fake('local');
        [$request, $period] = $this->submitSheets();
        $admin = $this->admin();

        $this->actingAs($admin)->post(route('admin.voucher-requests.validate', $request))->assertSessionHas('success');
        $this->actingAs($admin)
            ->post(route('admin.voucher-requests.cancel', $request), ['serial_ids' => [$request->serials[1]->id], 'cancel_reason' => 'Pulang naik kereta'])
            ->assertSessionHas('success');

        $this->assertSame('on_progress', $request->fresh()->status);

        $this->actingAs($request->user)
            ->post(route('user.vouchers.complete', $request), ['sheets' => [[
                'nominal' => 150000,
                'hull_number' => 'BB 1',
                'driver_name' => 'Budi',
                'photo' => UploadedFile::fake()->image('a.jpg'),
            ]]])
            ->assertSessionHas('success');

        $fresh = $request->fresh();
        $this->assertSame('done', $fresh->status);
        $this->assertSame(150000, $fresh->nominal);
        $this->assertSame(1, $this->quotaFor($period, 'SED')->usedCount());

        $cancelled = $fresh->cancelledSerials->sole();
        $this->assertSame('SED-002', $cancelled->serial_number);
        $this->assertSame('Pulang naik kereta', $cancelled->cancel_reason);
        $this->assertSame((int) $admin->id, (int) $cancelled->cancelled_by);
        $this->assertNull($cancelled->nominal);

        // Laporan Excel memuat lembar yang dibatalkan di baris sendiri.
        $path = tempnam(sys_get_temp_dir(), 'voucher');
        file_put_contents($path, $this->actingAs($admin)->get(route('admin.voucher-report', ['export' => 'details']))->streamedContent());
        $rows = IOFactory::load($path)->getActiveSheet()->toArray();
        unlink($path);

        $column = fn (string $header) => array_column(array_slice($rows, 1), array_search($header, $rows[0], true));
        $this->assertSame(['SED-001', 'SED-002'], $column('Nomor Seri / Nomor Request'));
        $this->assertSame(['Done', 'Cancel'], $column('Status'));
        $this->assertSame('Pulang naik kereta', $column('Alasan Cancel')[1]);
    }

    public function test_cancelled_number_can_be_used_by_another_request(): void
    {
        [$request] = $this->submitSheets(2, 2);
        $this->actingAs($request->user)->post(route('user.vouchers.cancel', $request), ['serial_ids' => [$request->serials[0]->id]]);

        $this->actingAs($this->regularUser())
            ->post(route('user.vouchers.store'), $this->submitPayload('SED', ['serial_number' => 'SED-001']))
            ->assertSessionHas('success');

        $this->assertSame(2, VoucherRequest::count());
    }

    public function test_cancelling_the_last_sheets_cancels_the_request(): void
    {
        [$request, $period] = $this->submitSheets(3);
        $ids = $request->serials->pluck('id')->all();

        $this->actingAs($request->user)->post(route('user.vouchers.cancel', $request), ['serial_ids' => [$ids[0]]]);
        $this->assertSame('pending', $request->fresh()->status);

        $this->actingAs($request->user)->post(route('user.vouchers.cancel', $request), ['serial_ids' => [$ids[1], $ids[2]]]);
        $this->assertSame('cancelled', $request->fresh()->status);
        $this->assertSame(3, $this->quotaFor($period, 'SED')->remaining());
        $this->assertCount(3, $this->availableNumbers($period));
    }

    public function test_without_selection_the_whole_request_is_cancelled(): void
    {
        [$request, $period] = $this->submitSheets();

        $this->actingAs($request->user)->post(route('user.vouchers.cancel', $request))->assertSessionHas('success');

        $this->assertSame('cancelled', $request->fresh()->status);
        $this->assertSame(3, $this->quotaFor($period, 'SED')->remaining());
    }

    public function test_invalid_selection_is_refused(): void
    {
        [$request] = $this->submitSheets(3);
        $ids = $request->serials->pluck('id')->all();
        $cancel = fn (array $data) => $this->actingAs($request->user)->post(route('user.vouchers.cancel', $request), $data);

        $cancel(['serial_ids' => []])->assertSessionHasErrors('serial_ids');
        $cancel(['serial_ids' => [$ids[0], 999999]])->assertSessionHas('error');
        $this->assertSame(3, $request->fresh()->quantity);

        $cancel(['serial_ids' => [$ids[0]]])->assertSessionHas('success');
        $cancel(['serial_ids' => [$ids[0]]])->assertSessionHas('error');
        $this->assertSame(2, $request->fresh()->quantity);
    }

    public function test_status_and_reason_rules_also_apply_to_partial_cancel(): void
    {
        [$request] = $this->submitSheets();
        $data = ['serial_ids' => [$request->serials[0]->id]];

        $this->actingAs($this->subAdmin(['FPD']))
            ->post(route('admin.voucher-requests.cancel', $request), [...$data, 'cancel_reason' => 'x'])
            ->assertForbidden();
        $this->actingAs($this->subAdmin(['SED']))
            ->post(route('admin.voucher-requests.cancel', $request), $data)
            ->assertSessionHasErrors('cancel_reason');

        $request->update(['status' => 'on_progress']);
        $this->actingAs($request->user)->post(route('user.vouchers.cancel', $request), $data)->assertSessionHas('error');

        $this->assertSame(2, $request->fresh()->quantity);
    }
}
