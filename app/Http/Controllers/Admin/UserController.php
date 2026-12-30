<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Models\Department;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    /**
     * Display a listing of users.
     */
    public function index(Request $request): Response
    {
        $search = $request->query('search', '');
        $role = $request->query('role', 'all');

        $users = User::select('id', 'name', 'email', 'personal_number', 'role', 'events_access', 'created_at')
            ->with('managedDepartments:id,code')
            ->when($search !== '', function ($query) use ($search) {
                $term = '%'.$search.'%';
                $query->where(function ($inner) use ($term) {
                    $inner->where('name', 'like', $term)
                        ->orWhere('email', 'like', $term)
                        ->orWhere('personal_number', 'like', $term);
                });
            })
            ->when($role !== 'all' && $role !== '', fn ($query) => $query->where('role', $role))
            ->orderBy('created_at', 'desc')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'personal_number' => $user->personal_number,
                'role' => $user->role,
                'events_access' => $user->events_access,
                'created_at' => $user->created_at,
                'managed_departments' => $user->managedDepartments
                    ->map(fn (Department $d) => ['id' => $d->id, 'code' => $d->code])
                    ->values(),
            ]);

        return Inertia::render('Admin/ManageUsers', [
            'users' => $users,
            'departments' => Department::orderBy('code')->get(['id', 'code', 'name', 'is_active']),
            'filters' => [
                'search' => $search,
                'role' => $role,
            ],
        ]);
    }

    /**
     * Store a newly created user in storage.
     */
    public function store(StoreUserRequest $request): RedirectResponse
    {
        try {
            $data = [
                ...$this->roleAttributes($request),
                'name' => $request->name,
                'password' => $request->password,
            ];

            DB::transaction(function () use ($data, $request) {
                $user = User::create($data);
                $this->syncManagedDepartments($user, $request);
            });

            return $this->redirectToUsersIndex($request)
                ->with('success', 'User berhasil ditambahkan! Akun siap digunakan.');
        } catch (\Exception $e) {
            return redirect()
                ->back()
                ->with('error', 'Gagal menambahkan user: '.$e->getMessage())
                ->withInput();
        }
    }

    /**
     * Update the specified user in storage.
     */
    public function update(UpdateUserRequest $request, User $user): RedirectResponse
    {
        try {
            $data = [
                ...$this->roleAttributes($request),
                'name' => $request->name,
            ];

            if ($request->filled('password')) {
                $data['password'] = $request->password;
            }

            DB::transaction(function () use ($user, $data, $request) {
                $user->update($data);
                $this->syncManagedDepartments($user, $request);
            });

            return $this->redirectToUsersIndex($request)
                ->with('success', 'User berhasil diupdate!');
        } catch (\Exception $e) {
            return redirect()
                ->back()
                ->with('error', 'Gagal mengupdate user: '.$e->getMessage())
                ->withInput();
        }
    }

    /**
     * Remove the specified user from storage.
     */
    public function destroy(Request $request, User $user): RedirectResponse
    {
        try {
            if ($user->id === auth()->id()) {
                return redirect()
                    ->back()
                    ->with('error', 'Tidak dapat menghapus akun Anda sendiri!');
            }

            if ($user->voucherRequests()->exists()) {
                return redirect()
                    ->back()
                    ->with('error', 'User ini punya riwayat voucher sehingga tidak dapat dihapus. Riwayat dan hitungan kuota voucher harus tetap tersimpan.');
            }

            if ($user->hasApprovalHistory()) {
                return redirect()
                    ->back()
                    ->with('error', 'User ini punya riwayat pengajuan atau approval, sehingga tidak dapat dihapus.');
            }

            $user->delete();

            return $this->redirectToUsersIndex($request)
                ->with('success', 'User berhasil dihapus!');
        } catch (\Exception $e) {
            return redirect()
                ->back()
                ->with('error', 'Gagal menghapus user: '.$e->getMessage());
        }
    }

    /**
     * Atribut yang bergantung pada role. User & Sub Admin login dengan
     * personal number dan akses Events-nya bisa dipilih; Admin login
     * dengan email dan selalu mengelola Events.
     *
     * @return array<string, mixed>
     */
    protected function roleAttributes(Request $request): array
    {
        if ($request->role === 'admin') {
            return [
                'role' => 'admin',
                'email' => $request->email,
                'events_access' => 'manage',
            ];
        }

        return [
            'role' => $request->role,
            'personal_number' => $request->personal_number,
            'email' => $request->email ?: null,
            'events_access' => $request->events_access ?? 'participate',
        ];
    }

    /**
     * Penugasan departemen hanya berlaku untuk Sub Admin; role lain dikosongkan.
     */
    protected function syncManagedDepartments(User $user, Request $request): void
    {
        $user->managedDepartments()->sync(
            $request->role === 'sub_admin' ? array_map('intval', (array) $request->input('department_ids', [])) : []
        );
    }

    protected function redirectToUsersIndex(Request $request): RedirectResponse
    {
        $query = array_filter([
            'page' => $request->query('page'),
            'search' => $request->query('search'),
            'role' => $request->query('role'),
        ], fn ($value) => $value !== null && $value !== '');

        return redirect()->route('admin.users', $query);
    }
}
