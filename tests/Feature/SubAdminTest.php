<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Concerns\CreatesVoucherData;
use Tests\TestCase;

class SubAdminTest extends TestCase
{
    use CreatesVoucherData;
    use RefreshDatabase;

    private function subAdminPayload(array $overrides = []): array
    {
        return [
            'name' => 'Sari',
            'personal_number' => '12345678',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'sub_admin',
            'events_access' => 'participate',
            'department_ids' => [$this->dept('SED')->id, $this->dept('FPD')->id],
            ...$overrides,
        ];
    }

    public function test_admin_can_create_sub_admin_with_departments(): void
    {
        $this->actingAs($this->admin())
            ->post(route('admin.users.store'), $this->subAdminPayload())
            ->assertSessionHasNoErrors()
            ->assertSessionHas('success');

        $subAdmin = User::where('personal_number', '12345678')->firstOrFail();

        $this->assertSame('sub_admin', $subAdmin->role);
        $this->assertEqualsCanonicalizing(['SED', 'FPD'], $subAdmin->managedDepartments->pluck('code')->all());
    }

    public function test_sub_admin_does_not_automatically_manage_events(): void
    {
        $this->actingAs($this->admin())
            ->post(route('admin.users.store'), $this->subAdminPayload(['events_access' => 'view']))
            ->assertSessionHasNoErrors();

        $this->assertSame('view', User::where('personal_number', '12345678')->value('events_access'));
    }

    public function test_sub_admin_requires_at_least_one_department_and_personal_number(): void
    {
        $this->actingAs($this->admin())
            ->post(route('admin.users.store'), $this->subAdminPayload(['department_ids' => [], 'personal_number' => '']))
            ->assertSessionHasErrors(['department_ids', 'personal_number']);
    }

    public function test_changing_sub_admin_to_user_clears_departments(): void
    {
        $subAdmin = $this->subAdmin(['SED']);
        $subAdmin->update(['personal_number' => '87654321', 'name' => 'Sari']);

        $this->actingAs($this->admin())
            ->put(route('admin.users.update', $subAdmin), [
                'name' => 'Sari',
                'personal_number' => '87654321',
                'role' => 'user',
                'events_access' => 'participate',
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame('user', $subAdmin->fresh()->role);
        $this->assertSame(0, $subAdmin->managedDepartments()->count());
    }

    public function test_user_list_shows_sub_admin_departments(): void
    {
        $this->subAdmin(['SED', 'FPD']);

        $this->actingAs($this->admin())
            ->get(route('admin.users', ['role' => 'sub_admin']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/ManageUsers')
                ->has('users.data', 1)
                ->has('users.data.0.managed_departments', 2)
                ->has('departments', 5));
    }

    public function test_sub_admin_is_blocked_from_other_admin_pages(): void
    {
        $subAdmin = $this->subAdmin();

        $this->actingAs($subAdmin)->get(route('admin.users'))->assertRedirect(route('user.dashboard'));
        $this->actingAs($subAdmin)->get(route('admin.voucher-periods.index'))->assertRedirect(route('user.dashboard'));
        $this->actingAs($subAdmin)->get(route('admin.departments.index'))->assertRedirect(route('user.dashboard'));
    }

    public function test_voucher_management_pages_allow_admin_and_sub_admin_only(): void
    {
        $this->actingAs($this->admin())->get(route('admin.voucher-requests.index'))->assertOk();
        $this->actingAs($this->subAdmin())->get(route('admin.voucher-requests.index'))->assertOk();
        $this->actingAs($this->subAdmin())->get(route('admin.voucher-report'))->assertOk();

        $this->actingAs($this->regularUser())->get(route('admin.voucher-requests.index'))->assertRedirect(route('user.dashboard'));
        $this->actingAs($this->regularUser())->get(route('admin.voucher-report'))->assertRedirect(route('user.dashboard'));

        // Sub Admin tanpa departemen tidak punya apa pun untuk dikelola
        $this->actingAs($this->subAdmin([]))->get(route('admin.voucher-requests.index'))->assertRedirect(route('user.dashboard'));
    }

    public function test_shared_props_expose_voucher_access_and_pending_badge(): void
    {
        $period = $this->activePeriod(['SED' => 5, 'FPD' => 5]);
        $this->makeVoucherRequest($this->regularUser(), $period, 'SED');
        $this->makeVoucherRequest($this->regularUser(), $period, 'FPD');

        $this->actingAs($this->subAdmin(['SED']))
            ->get(route('user.dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('auth.user.role', 'sub_admin')
                ->where('auth.user.can_manage_vouchers', true)
                ->where('voucherPendingCount', 1));

        $this->actingAs($this->regularUser())
            ->get(route('user.dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('auth.user.can_manage_vouchers', false)
                ->where('voucherPendingCount', null));
    }

    public function test_user_with_voucher_history_cannot_be_deleted(): void
    {
        $period = $this->activePeriod();
        $owner = $this->regularUser();
        $this->makeVoucherRequest($owner, $period, 'SED');

        $this->actingAs($this->admin())
            ->delete(route('admin.users.destroy', $owner))
            ->assertSessionHas('error');

        $this->assertModelExists($owner);
    }
}
