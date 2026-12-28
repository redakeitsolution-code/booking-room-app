<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * Menu kelola voucher: Admin, atau Sub Admin yang memegang minimal 1 departemen.
 * Pembatasan per departemen dilakukan di VoucherRequestPolicy dan query controller.
 */
class EnsureVoucherManage
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            return redirect()->route('login')->with('error', 'Silakan login terlebih dahulu.');
        }

        if ($user->canManageVouchers()) {
            return $next($request);
        }

        $message = 'Akses ditolak. Hanya Admin dan Sub Admin yang dapat mengelola voucher.';

        if ($request->expectsJson()) {
            return response()->json(['message' => $message], 403);
        }

        if ($request->header('X-Inertia')) {
            return Inertia::render('Errors/403')->toResponse($request)->setStatusCode(403);
        }

        return redirect()->route('user.dashboard')->with('error', $message);
    }
}
