<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Room;
use App\Models\User;
use Inertia\Inertia;

class ReportController extends Controller
{
    /**
     * Display admin report page
     */
    public function index()
    {
        $bookings = Booking::with(['room', 'user', 'additionalItems'])
            ->orderBy('date', 'desc')
            ->orderBy('start_time', 'desc')
            ->get()
            ->map(function ($booking) {
                // Format date for display
                $booking->date = $booking->date->format('Y-m-d');
                // Ensure time is in H:i format
                $booking->start_time = date('H:i', strtotime($booking->start_time));
                $booking->end_time = date('H:i', strtotime($booking->end_time));
                return $booking;
            });

        $stats = [
            'total_bookings' => Booking::count(),
            'total_rooms' => Room::count(),
            'total_users' => User::where('role', 'user')->count(),
            'completed_bookings' => Booking::where('status', 'completed')->count(),
            'cancelled_bookings' => Booking::where('status', 'cancelled')->count(),
            'confirmed_bookings' => Booking::where('status', 'confirmed')->count(),
        ];

        return Inertia::render('Admin/Report', [
            'bookings' => $bookings,
            'stats' => $stats,
        ]);
    }
}



