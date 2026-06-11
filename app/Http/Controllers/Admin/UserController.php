<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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
            ->withQueryString();

        return Inertia::render('Admin/ManageUsers', [
            'users' => $users,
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
                'name' => $request->name,
                'password' => $request->password,
                'role' => $request->role,
            ];

            if ($request->role === 'user') {
                $data['personal_number'] = $request->personal_number;
                $data['email'] = $request->email ?: null;
                $data['events_access'] = $request->events_access ?? 'participate';
            } else {
                $data['email'] = $request->email;
                $data['events_access'] = 'manage';
            }

            User::create($data);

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
                'name' => $request->name,
                'role' => $request->role,
            ];

            if ($request->role === 'user') {
                $data['personal_number'] = $request->personal_number;
                $data['email'] = $request->email ?: null;
                $data['events_access'] = $request->events_access ?? 'participate';
            } else {
                $data['email'] = $request->email;
                $data['events_access'] = 'manage';
            }

            if ($request->filled('password')) {
                $data['password'] = $request->password;
            }

            $user->update($data);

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

            $user->delete();

            return $this->redirectToUsersIndex($request)
                ->with('success', 'User berhasil dihapus!');
        } catch (\Exception $e) {
            return redirect()
                ->back()
                ->with('error', 'Gagal menghapus user: '.$e->getMessage());
        }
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
