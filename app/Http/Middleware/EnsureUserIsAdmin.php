<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsAdmin
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Check if user is authenticated
        if (!auth()->check()) {
            return redirect()->route('login')->with('error', 'Silakan login terlebih dahulu.');
        }

        // Check if user is admin
        if (auth()->user()->role !== 'admin') {
            // If request expects JSON (API), return JSON response
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => 'Akses ditolak. Hanya admin yang dapat mengakses halaman ini.',
                ], 403);
            }

            // For Inertia requests, render 403 page
            if ($request->header('X-Inertia')) {
                return \Inertia\Inertia::render('Errors/403');
            }

            // For regular web requests, redirect to user dashboard with error message
            return redirect()
                ->route('user.dashboard')
                ->with('error', 'Akses ditolak. Hanya admin yang dapat mengakses halaman ini.');
        }

        return $next($request);
    }
}
