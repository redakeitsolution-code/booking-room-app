<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;

class CalendarController extends Controller
{
    /**
     * Display user calendar
     */
    public function index()
    {
        $userId = Auth::id();

        $bookings = Booking::with(['room'])
            ->where('user_id', $userId)
            ->orderBy('date', 'asc')
            ->orderBy('start_time', 'asc')
            ->get()
            ->map(function ($booking) {
                // Format date for display
                $booking->date = $booking->date->format('Y-m-d');
                // Ensure time is in H:i format
                $booking->start_time = date('H:i', strtotime($booking->start_time));
                $booking->end_time = date('H:i', strtotime($booking->end_time));
                return $booking;
            });

        return Inertia::render('User/Calendar', [
            'bookings' => $bookings,
        ]);
    }
}



