<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;

class ReportController extends Controller
{
    /**
     * Display user report page
     */
    public function index()
    {
        $userId = Auth::id();

        $bookings = Booking::with(['room'])
            ->where('user_id', $userId)
            ->orderBy('date', 'desc')
            ->orderBy('start_time', 'desc')
            ->get();

        $stats = [
            'total_bookings' => Booking::where('user_id', $userId)->count(),
            'confirmed_bookings' => Booking::where('user_id', $userId)
                ->where('status', 'confirmed')
                ->count(),
            'cancelled_bookings' => Booking::where('user_id', $userId)
                ->where('status', 'cancelled')
                ->count(),
            'completed_bookings' => Booking::where('user_id', $userId)
                ->where('status', 'completed')
                ->count(),
        ];

        return Inertia::render('User/Report', [
            'bookings' => $bookings,
            'stats' => $stats,
        ]);
    }
}

