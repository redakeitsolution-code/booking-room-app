<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    /**
     * Display a listing of users.
     */
    public function index(): Response
    {
        $users = User::select('id', 'name', 'email', 'personal_number', 'role', 'created_at')
            ->orderBy('created_at', 'desc')
            ->get();

        return Inertia::render('Admin/ManageUsers', [
            'users' => $users,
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
                'password' => bcrypt($request->password),
                'role' => $request->role,
            ];

            if ($request->role === 'user') {
                $data['personal_number'] = $request->personal_number;
                $data['email'] = $request->email ?: null; // Optional for user
            } else {
                $data['email'] = $request->email; // Required for admin
            }

            User::create($data);

            return redirect()
                ->route('admin.users')
                ->with('success', 'User berhasil ditambahkan! Akun siap digunakan.');
        } catch (\Exception $e) {
            return redirect()
                ->back()
                ->with('error', 'Gagal menambahkan user: ' . $e->getMessage())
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
                $data['email'] = $request->email ?: null; // Optional for user
            } else {
                $data['email'] = $request->email; // Required for admin
            }

            // Only update password if provided
            if ($request->filled('password')) {
                $data['password'] = bcrypt($request->password);
            }

            $user->update($data);

            return redirect()
                ->route('admin.users')
                ->with('success', 'User berhasil diupdate!');
        } catch (\Exception $e) {
            return redirect()
                ->back()
                ->with('error', 'Gagal mengupdate user: ' . $e->getMessage())
                ->withInput();
        }
    }

    /**
     * Remove the specified user from storage.
     */
    public function destroy(User $user): RedirectResponse
    {
        try {
            // Prevent deleting own account
            if ($user->id === auth()->id()) {
                return redirect()
                    ->back()
                    ->with('error', 'Tidak dapat menghapus akun Anda sendiri!');
            }

            $user->delete();

            return redirect()
                ->route('admin.users')
                ->with('success', 'User berhasil dihapus!');
        } catch (\Exception $e) {
            return redirect()
                ->back()
                ->with('error', 'Gagal menghapus user: ' . $e->getMessage());
        }
    }
}
