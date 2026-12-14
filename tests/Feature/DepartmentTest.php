<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Department;
use App\Models\Room;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DepartmentTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::factory()->create(['role' => 'admin']);
    }

    private function user(): User
    {
        return User::factory()->create(['role' => 'user']);
    }

    private function room(): Room
    {
        return Room::create([
            'name' => 'Ruang Test',
            'capacity' => 10,
            'facilities' => 'AC',
            'status' => 'available',
        ]);
    }

    private function bookingPayload(Room $room, string $department): array
    {
        return [
            'room_id' => $room->id,
            'booker_name' => 'Tester',
            'department' => $department,
            'participants_count' => 3,
            'title' => 'Rapat',
            'date' => now()->addDay()->toDateString(),
            'start_time' => '09:00',
            'end_time' => '10:00',
            'participants_list' => "A\nB\nC",
        ];
    }

    private function useInBooking(Department $department): void
    {
        $room = $this->room();

        Booking::create([
            'user_id' => $this->user()->id,
            'department' => $department->code,
            'room_id' => $room->id,
            'title' => 'Rapat lama',
            'date' => now()->toDateString(),
            'start_time' => '09:00:00',
            'end_time' => '10:00:00',
            'status' => 'confirmed',
        ]);
    }

    public function test_migration_seeds_initial_departments(): void
    {
        $this->assertEqualsCanonicalizing(
            ['SED', 'FPD', 'PPC', 'FGP', 'BCS'],
            Department::pluck('code')->all(),
        );
    }

    public function test_admin_can_view_department_list(): void
    {
        $this->actingAs($this->admin())
            ->get(route('admin.departments.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Departments/Index')
                ->has('departments', 5));
    }

    public function test_non_admin_cannot_access_department_management(): void
    {
        $user = $this->user();
        $department = Department::first();

        $this->actingAs($user)->get(route('admin.departments.index'))->assertRedirect(route('user.dashboard'));
        $this->actingAs($user)->post(route('admin.departments.store'), ['code' => 'X', 'name' => 'X'])->assertRedirect(route('user.dashboard'));
        $this->actingAs($user)->delete(route('admin.departments.destroy', $department))->assertRedirect(route('user.dashboard'));

        $this->assertDatabaseMissing('departments', ['code' => 'X']);
        $this->assertDatabaseHas('departments', ['id' => $department->id]);
    }

    public function test_admin_can_create_department_and_code_is_uppercased(): void
    {
        $this->actingAs($this->admin())
            ->post(route('admin.departments.store'), ['code' => ' hrd ', 'name' => 'Human Resources Department'])
            ->assertRedirect(route('admin.departments.index'))
            ->assertSessionHas('success');

        $this->assertDatabaseHas('departments', [
            'code' => 'HRD',
            'name' => 'Human Resources Department',
            'is_active' => true,
        ]);
    }

    public function test_department_code_and_name_must_be_unique_and_well_formed(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('admin.departments.store'), ['code' => 'sed', 'name' => 'Duplikat Kode'])
            ->assertSessionHasErrors('code');

        $this->actingAs($admin)
            ->post(route('admin.departments.store'), ['code' => 'NEW', 'name' => 'Strategic Funding Ecosystem Department'])
            ->assertSessionHasErrors('name');

        $this->actingAs($admin)
            ->post(route('admin.departments.store'), ['code' => 'A B', 'name' => 'Kode Pakai Spasi'])
            ->assertSessionHasErrors('code');
    }

    public function test_admin_can_rename_and_deactivate_department_in_use(): void
    {
        $department = Department::where('code', 'SED')->first();
        $this->useInBooking($department);

        $this->actingAs($this->admin())
            ->put(route('admin.departments.update', $department), [
                'code' => 'SED',
                'name' => 'Nama Baru',
                'is_active' => false,
            ])
            ->assertSessionHasNoErrors()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('departments', ['id' => $department->id, 'name' => 'Nama Baru', 'is_active' => false]);
    }

    public function test_code_of_department_in_use_cannot_be_changed(): void
    {
        $department = Department::where('code', 'SED')->first();
        $this->useInBooking($department);

        $this->actingAs($this->admin())
            ->put(route('admin.departments.update', $department), ['code' => 'SEDX', 'name' => $department->name])
            ->assertSessionHasErrors('code');

        $this->assertDatabaseHas('departments', ['id' => $department->id, 'code' => 'SED']);
    }

    public function test_code_of_unused_department_can_be_changed(): void
    {
        $department = Department::where('code', 'FPD')->first();

        $this->actingAs($this->admin())
            ->put(route('admin.departments.update', $department), ['code' => 'RFPD', 'name' => $department->name])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('departments', ['id' => $department->id, 'code' => 'RFPD']);
    }

    public function test_department_in_use_cannot_be_deleted(): void
    {
        $department = Department::where('code', 'SED')->first();
        $this->useInBooking($department);

        $this->actingAs($this->admin())
            ->delete(route('admin.departments.destroy', $department))
            ->assertSessionHas('error');

        $this->assertDatabaseHas('departments', ['id' => $department->id]);
    }

    public function test_unused_department_can_be_deleted(): void
    {
        $department = Department::where('code', 'BCS')->first();

        $this->actingAs($this->admin())
            ->delete(route('admin.departments.destroy', $department))
            ->assertSessionHas('success');

        $this->assertDatabaseMissing('departments', ['id' => $department->id]);
    }

    public function test_booking_form_lists_only_active_departments(): void
    {
        Department::where('code', 'PPC')->update(['is_active' => false]);

        $this->actingAs($this->user())
            ->get(route('user.rooms'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('User/Rooms')
                ->has('departments', 4)
                ->where('departments', fn ($departments) => collect($departments)->pluck('code')->doesntContain('PPC')));
    }

    public function test_booking_accepts_active_department(): void
    {
        $room = $this->room();

        $this->actingAs($this->user())
            ->post(route('user.bookings.store'), $this->bookingPayload($room, 'SED'))
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('user.my-bookings'));

        $this->assertDatabaseHas('bookings', ['room_id' => $room->id, 'department' => 'SED']);
    }

    public function test_booking_rejects_unknown_or_inactive_department(): void
    {
        $room = $this->room();
        $user = $this->user();
        Department::where('code', 'FGP')->update(['is_active' => false]);

        $this->actingAs($user)
            ->post(route('user.bookings.store'), $this->bookingPayload($room, 'MARKETING'))
            ->assertSessionHasErrors('department');

        $this->actingAs($user)
            ->post(route('user.bookings.store'), $this->bookingPayload($room, 'FGP'))
            ->assertSessionHasErrors('department');

        $this->assertDatabaseCount('bookings', 0);
    }
}
