<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Room;
use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;

class DashboardController extends Controller
{
    /**
     * Display user dashboard
     */
    public function index()
    {
        $userId = Auth::id();

        $stats = [
            'my_bookings' => Booking::where('user_id', $userId)->count(),
            'confirmed_bookings' => Booking::where('user_id', $userId)
                ->where('status', 'confirmed')
                ->count(),
            'today_bookings' => Booking::where('user_id', $userId)
                ->whereDate('date', today())
                ->count(),
            'total_rooms' => Room::where('status', 'available')->count(),
        ];

        $upcomingBookings = Booking::with(['room'])
            ->where('user_id', $userId)
            ->where('date', '>=', today())
            ->whereIn('status', ['confirmed', 'pending'])
            ->orderBy('date', 'asc')
            ->orderBy('start_time', 'asc')
            ->limit(5)
            ->get()
            ->map(function ($booking) {
                // Format date for display
                $booking->date = $booking->date->format('Y-m-d');
                // Ensure time is in H:i format
                $booking->start_time = date('H:i', strtotime($booking->start_time));
                $booking->end_time = date('H:i', strtotime($booking->end_time));
                return $booking;
            });

        return Inertia::render('User/Dashboard', [
            'stats' => $stats,
            'upcomingBookings' => $upcomingBookings,
        ]);
    }
}



