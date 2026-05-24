<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureEventsAccess
{
    /**
     * @param  string  $min  Minimum level: view, participate, manage
     */
    public function handle(Request $request, Closure $next, string $min = 'view'): Response
    {
        $user = $request->user();

        if (! $user) {
            abort(403);
        }

        if ($user->role === 'admin') {
            return $next($request);
        }

        $levels = ['none' => 0, 'view' => 1, 'participate' => 2, 'manage' => 3];
        $required = $levels[$min] ?? 1;
        $current = $levels[$user->events_access ?? 'none'] ?? 0;

        if ($current < $required) {
            abort(403, 'Anda tidak memiliki akses ke modul events.');
        }

        return $next($request);
    }
}
