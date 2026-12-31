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
            'quantity' => 1,
            'serial_number' => null,
            'location_to' => 'Bandara Soekarno-Hatta',
        ]);
        $this->assertSame(['SED-001'], VoucherRequest::firstOrFail()->voucherNumbers());
        $this->assertSame(1, $this->quotaFor($period, 'SED')->remaining());
    }

    public function test_user_can_request_several_sheets_at_once(): void
    {
        $period = $this->activePeriod(['SED' => 5]);
        $user = $this->regularUser();

        $this->actingAs($user)
            ->post(route('user.vouchers.store'), $this->submitPayload('SED', ['serial_numbers' => ['SED-003', ' sed-001 ', 'SED-004']]))
            ->assertSessionHasNoErrors()
            ->assertSessionHas('success', fn (string $m) => str_contains($m, '(3 lembar)') && str_contains($m, 'SED-003, SED-001, SED-004'));

        $request = VoucherRequest::firstOrFail();
        $this->assertSame(3, $request->quantity);
        $this->assertSame(['SED-003', 'SED-001', 'SED-004'], $request->voucherNumbers());
        $this->assertSame(2, $this->quotaFor($period, 'SED')->remaining());

        $this->actingAs($this->regularUser())
            ->get(route('user.vouchers.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('departmentOptions.0.physical.used', 3)
                ->where('departmentOptions.0.physical.remaining', 2)
                ->where('departmentOptions.0.physical.serials', ['SED-002', 'SED-005']));

        // Cancel mengembalikan semua lembarnya
        $this->actingAs($user)->post(route('user.vouchers.cancel', $request))->assertSessionHas('success');
        $this->assertSame(5, $this->quotaFor($period, 'SED')->remaining());
        $this->actingAs($user)
            ->post(route('user.vouchers.store'), $this->submitPayload('SED', ['serial_numbers' => $this->serials('SED', 5)]))
            ->assertSessionHas('success');
        $this->assertSame(0, $this->quotaFor($period, 'SED')->remaining());
    }

    public function test_sheets_must_fit_remaining_quota_and_be_available(): void
    {
        $period = $this->activePeriod(['SED' => 3]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED', attributes: ['serial_number' => 'SED-002']);
        $user = $this->regularUser();
        $submit = fn (array $serials) => $this->actingAs($user)
            ->post(route('user.vouchers.store'), $this->submitPayload('SED', ['serial_numbers' => $serials]));

        $submit(['SED-001', 'SED-003', 'SED-004'])->assertSessionHasErrors(['serial_numbers' => 'Sisa kuota Fisik SED tinggal 2 lembar. Kurangi jumlah lembarnya.']);
        // Satu nomor sudah dipegang request lain: seluruh request ditolak
        $submit(['SED-001', 'SED-002'])->assertSessionHasErrors(['serial_numbers' => 'Nomor seri SED-002 sudah tidak tersedia di SED. Nomor seri sudah diperbarui, silakan ajukan lagi.']);
        $submit(['SED-001', 'sed-001'])->assertSessionHasErrors('serial_numbers.1');
        $submit([])->assertSessionHasErrors('serial_numbers');
        $submit(['SED-001', ''])->assertSessionHasErrors('serial_numbers.1');

        $this->assertSame(1, VoucherRequest::count());
        $submit(['SED-003', 'SED-001'])->assertSessionHas('success');
        $this->assertSame(0, $this->quotaFor($period, 'SED')->remaining());
    }

    public function test_user_chooses_an_available_serial_of_the_department(): void
    {
        $this->activePeriod(['SED' => 3, 'FPD' => 1]);
        $submit = fn (?string $serial) => $this->actingAs($this->regularUser())
            ->post(route('user.vouchers.store'), $this->submitPayload('SED', ['serial_number' => $serial]));

        $submit(null)->assertSessionHasErrors('serial_numbers');
        // Nomor yang tidak disediakan, atau milik departemen lain
        $submit('BEBAS-1')->assertSessionHasErrors('serial_numbers');
        $submit('FPD-001')->assertSessionHasErrors('serial_numbers');
        $this->assertSame(0, VoucherRequest::count());

        $submit('SED-002')->assertSessionHas('success');
        // Nomor yang sudah dipilih user lain ditolak dan tidak ditawarkan lagi, walau masih Pending
        $submit('SED-002')->assertSessionHasErrors('serial_numbers');
        $this->assertSame(['SED-002'], VoucherRequest::firstOrFail()->voucherNumbers());

        $this->actingAs($this->regularUser())
            ->get(route('user.vouchers.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('departmentOptions.1.code', 'SED')
                ->where('departmentOptions.1.physical.serials', ['SED-001', 'SED-003']));
    }

    /** Kuota lama yang diketik manual: Fisik baru bisa diajukan setelah Admin mengisi nomor seri. */
    public function test_physical_request_needs_serials_from_admin(): void
    {
        $period = $this->activePeriod([]);
        $period->quotas()->create(['department_id' => $this->dept('SED')->id, 'quota' => 10]);
        $user = $this->regularUser();

        $this->actingAs($user)
            ->get(route('user.vouchers.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('departmentOptions.0.physical.remaining', 10)
                ->where('departmentOptions.0.physical.serials', []));

        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('SED'))->assertSessionHasErrors('serial_numbers');
        $this->assertSame(0, VoucherRequest::count());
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

    public function test_user_can_request_again_after_previous_request_is_done(): void
    {
        $this->activePeriod(['SED' => 5, 'FPD' => 5]);
        $user = $this->regularUser();

        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('SED'))->assertSessionHas('success');
        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('SED'))->assertSessionHas('error');
        // Departemen lain tetap boleh
        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('FPD'))->assertSessionHas('success');

        $first = VoucherRequest::orderBy('id')->firstOrFail();
        $first->update(['status' => VoucherRequest::STATUS_ON_PROGRESS]);
        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('SED'))->assertSessionHas('error');

        $first->update(['status' => VoucherRequest::STATUS_DONE]);
        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('SED'))->assertSessionHas('success');

        $this->assertSame(3, VoucherRequest::where('user_id', $user->id)->count());
        $this->assertSame(3, $this->quotaFor(VoucherRequest::firstOrFail()->quota->period, 'SED')->remaining());
    }

    public function test_once_per_department_rule_resets_in_a_new_period(): void
    {
        $user = $this->regularUser();
        $old = $this->periodStarting(now()->startOfMonth()->subMonth()->toDateString(), ['SED' => 5], 'Lalu');
        $this->makeVoucherRequest($user, $old, 'SED', VoucherRequest::STATUS_DONE);
        $this->periodStarting(now()->startOfMonth()->toDateString(), ['SED' => 5], 'Sekarang');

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

        // Nomor seri dari request yang dibatalkan bisa dipilih lagi
        $this->actingAs($user)->post(route('user.vouchers.store'), $this->submitPayload('FPD', ['serial_number' => 'FPD-001']))->assertSessionHas('success');
        $this->assertSame(1, VoucherRequest::where('status', 'pending')->count());
    }

    public function test_request_is_rejected_without_active_period(): void
    {
        $this->periodStarting(now()->addMonth()->startOfMonth()->toDateString(), ['SED' => 5], 'Nanti');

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

    public function test_each_sheet_has_its_own_date_and_route(): void
    {
        $this->activePeriod(['SED' => 5]);
        $user = $this->regularUser();
        $today = now()->toDateString();
        $tomorrow = now()->addDay()->toDateString();
        $trips = [
            ['usage_date' => $today, 'location_from' => 'Kantor', 'location_to' => 'Bandara'],
            ['usage_date' => $tomorrow, 'location_from' => 'Bandara', 'location_to' => 'Kantor'],
        ];
        $submit = fn (array $trips) => $this->actingAs($user)
            ->post(route('user.vouchers.store'), $this->submitPayload('SED', ['serial_numbers' => ['SED-001', 'SED-002'], 'trips' => $trips]));

        $submit([$trips[0]])->assertSessionHasErrors(['trips' => 'Isi tanggal dan rute untuk 2 perjalanan.']);
        $submit([$trips[0], [...$trips[1], 'location_to' => '']])->assertSessionHasErrors('trips.1.location_to');
        $this->assertSame(0, VoucherRequest::count());

        $submit($trips)->assertSessionHasNoErrors()->assertSessionHas('success');

        // Baris request menyimpan perjalanan pertama
        $this->assertDatabaseHas('voucher_requests', ['location_from' => 'Kantor', 'location_to' => 'Bandara', 'quantity' => 2]);

        $this->actingAs($user)
            ->get(route('user.vouchers.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->has('requests.data.0.sheets', 2)
                ->where('requests.data.0.sheets.0.number', 'SED-001')
                ->where('requests.data.0.sheets.0.usage_date', $today)
                ->where('requests.data.0.sheets.1.number', 'SED-002')
                ->where('requests.data.0.sheets.1.usage_date', $tomorrow)
                ->where('requests.data.0.sheets.1.location_from', 'Bandara')
                ->where('requests.data.0.sheets.1.location_to', 'Kantor'));
    }

    public function test_sheets_per_request_are_limited(): void
    {
        $max = VoucherRequest::MAX_SHEETS;
        $this->activePeriod(['SED' => $max + 1]);
        $submit = fn (int $count) => $this->actingAs($this->regularUser())
            ->post(route('user.vouchers.store'), $this->submitPayload('SED', ['serial_numbers' => $this->serials('SED', $count)]));

        $submit($max + 1)->assertSessionHasErrors('serial_numbers');
        $submit($max)->assertSessionHasNoErrors()->assertSessionHas('success');
    }

    public function test_request_form_is_validated(): void
    {
        $this->activePeriod();
        $user = $this->regularUser();

        $this->actingAs($user)
            ->post(route('user.vouchers.store'), $this->submitPayload('SED', [
                'usage_date' => now()->subDay()->toDateString(),
                'location_from' => '',
            ]))
            ->assertSessionHasErrors(['trips.0.usage_date', 'trips.0.location_from']);

        $this->actingAs($user)
            ->post(route('user.vouchers.store'), $this->submitPayload('SED', ['type' => 'digital']))
            ->assertSessionHasErrors('type');

        $this->actingAs($user)
            ->post(route('user.vouchers.store'), $this->submitPayload('SED', ['type' => 'electric']))
            ->assertSessionHasErrors('amount');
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
                ->where('departmentOptions.0.physical.remaining', 1)
                ->where('departmentOptions.0.physical.has_active', false)
                ->where('departmentOptions.1.code', 'SED')
                ->where('departmentOptions.1.physical.remaining', 2)
                ->where('departmentOptions.1.physical.has_active', true)
                ->where('departmentOptions.1.electric.has_active', false)
                ->has('requests.data', 1)
                ->where('requests.data.0.department.code', 'SED')
                ->where('requests.data.0.status_label', 'Pending'));
    }
}
