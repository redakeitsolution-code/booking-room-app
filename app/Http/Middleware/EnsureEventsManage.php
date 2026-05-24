<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureEventsManage
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            abort(403);
        }

        if ($user->role === 'admin' || $user->events_access === 'manage') {
            return $next($request);
        }

        abort(403, 'Anda tidak memiliki akses untuk mengelola events.');
    }
}
