<?php

namespace App\Http\Middleware;

use App\Models\VoucherRequest;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $panelMode = $request->session()->get('panel_mode');
        
        // If user is admin and no panel mode set, default to admin
        if ($user && $user->role === 'admin' && !$panelMode) {
            $panelMode = 'admin';
            $request->session()->put('panel_mode', 'admin');
        }
        
        // If user is not admin, always use user panel
        if ($user && $user->role !== 'admin') {
            $panelMode = 'user';
        }

        // Get fresh CSRF token
        $csrfToken = $request->session()->token();
        
        // Update meta tag CSRF token in response header for client-side update
        if ($request->header('X-Inertia')) {
            // Inertia will handle this automatically, but we share it in props too
        }

        $timezone = config('app.timezone', 'Asia/Jakarta');

        return [
            ...parent::share($request),
            'appTimezone' => $timezone,
            'appTimezoneLabel' => match ($timezone) {
                'Asia/Jakarta' => 'WIB',
                'Asia/Makassar' => 'WITA',
                'Asia/Jayapura' => 'WIT',
                default => $timezone,
            },
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'personal_number' => $user->personal_number,
                    'role' => $user->role ?? 'user',
                    'events_access' => $user->effectiveEventsAccess(),
                    'can_manage_vouchers' => $user->canManageVouchers(),
                    'managed_department_ids' => $user->managedDepartmentIds(),
                ] : null,
            ],
            // Badge menu kelola voucher: request Pending di departemen yang boleh dikelola
            'voucherPendingCount' => fn () => $user && $user->canManageVouchers()
                ? VoucherRequest::query()
                    ->manageableBy($user)
                    ->where('status', VoucherRequest::STATUS_PENDING)
                    ->count()
                : null,
            'panelMode' => $panelMode ?? 'user',
            'csrfToken' => $csrfToken,
            'flash' => [
                'success' => $request->session()->get('success'),
                'error' => $request->session()->get('error'),
            ],
        ];
    }
}
