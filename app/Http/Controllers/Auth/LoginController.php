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
        $request->validate([
            'email' => ['required'],
            'password' => ['required'],
        ], [
            'email.required' => 'Email atau Personal Number wajib diisi.',
            'password.required' => 'Password wajib diisi.',
        ]);

        $loginField = trim($request->email);
        $password = $request->password;

        // Determine if login field is email or personal_number
        $isEmail = filter_var($loginField, FILTER_VALIDATE_EMAIL);
        
        // Find user by email or personal_number
        $user = null;
        if ($isEmail) {
            $user = \App\Models\User::where('email', strtolower($loginField))->first();
        } else {
            // Check if it's a personal_number (max 8 digits)
            if (strlen($loginField) <= 8 && ctype_digit($loginField)) {
                $user = \App\Models\User::where('personal_number', $loginField)->first();
            }
        }

        if (!$user) {
            return back()->withErrors([
                'email' => $isEmail ? 'Email tidak terdaftar dalam sistem.' : 'Personal Number tidak terdaftar dalam sistem.',
            ])->onlyInput('email');
        }

        // Attempt to authenticate with found user
        $credentials = [
            ($isEmail ? 'email' : 'personal_number') => $loginField,
            'password' => $password,
        ];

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

        // Password is wrong
        return back()->withErrors([
            'email' => 'Password yang Anda masukkan salah.',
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
