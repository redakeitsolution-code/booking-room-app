<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class LoginController extends Controller
{
    /**
     * Show the login form.
     */
    public function showLoginForm(): Response
    {
        // Redirect if already authenticated
        if (Auth::check()) {
            return $this->redirectBasedOnRole();
        }

        return Inertia::render('Auth/Login');
    }

    /**
     * Handle a login request.
     */
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required'],
        ], [
            'email.required' => 'Email wajib diisi.',
            'email.email' => 'Format email tidak valid.',
            'password.required' => 'Password wajib diisi.',
        ]);

        // Normalize email (trim and lowercase)
        $credentials['email'] = strtolower(trim($credentials['email']));

        // Attempt to authenticate
        if (Auth::attempt($credentials, $request->boolean('remember'))) {
            $request->session()->regenerate();

            // Get fresh user instance from database
            $user = Auth::user();
            $user->refresh(); // Ensure we have latest data from database

            // Set panel mode based on role (admin defaults to admin panel, user to user panel)
            if ($user->role === 'admin') {
                $request->session()->put('panel_mode', 'admin');
            } else {
                $request->session()->put('panel_mode', 'user');
            }

            return $this->redirectBasedOnRole();
        }

        // If authentication fails, check if user exists
        $user = \App\Models\User::where('email', $credentials['email'])->first();
        
        if (!$user) {
            return back()->withErrors([
                'email' => 'Email tidak terdaftar dalam sistem.',
            ])->onlyInput('email');
        }

        // Verify password manually for better error message
        if (!\Illuminate\Support\Facades\Hash::check($credentials['password'], $user->password)) {
            return back()->withErrors([
                'email' => 'Password yang Anda masukkan salah.',
            ])->onlyInput('email');
        }

        // User exists but password is wrong (fallback)
        return back()->withErrors([
            'email' => 'Email atau password tidak sesuai. Pastikan email dan password benar.',
        ])->onlyInput('email');
    }

    /**
     * Log the user out.
     */
    public function logout(Request $request)
    {
        Auth::logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login');
    }

    /**
     * Redirect user based on their role.
     */
    private function redirectBasedOnRole()
    {
        $user = Auth::user();

        if (!$user) {
            return redirect()->route('login');
        }

        // Refresh user from database to ensure we have latest role
        $user->refresh();

        // Get role and normalize it (trim, lowercase)
        $role = strtolower(trim($user->role ?? 'user'));

        // Debug: Log role for troubleshooting (only in debug mode)
        if (config('app.debug')) {
            \Log::info('User login redirect', [
                'user_id' => $user->id,
                'email' => $user->email,
                'role' => $role,
                'role_from_db' => $user->role,
            ]);
        }

        // Check if user is admin
        if ($role === 'admin') {
            return redirect()->route('admin.dashboard');
        }

        // Default to user dashboard
        return redirect()->route('user.dashboard');
    }
}
