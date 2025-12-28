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
        $bookings = Booking::with(['room', 'user'])
            ->orderBy('date', 'desc')
            ->orderBy('start_time', 'desc')
            ->get();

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

