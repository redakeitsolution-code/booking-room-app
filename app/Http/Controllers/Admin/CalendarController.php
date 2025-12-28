<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Room;
use Inertia\Inertia;

class CalendarController extends Controller
{
    /**
     * Display admin calendar
     */
    public function index()
    {
        $bookings = Booking::with(['room', 'user', 'additional_items'])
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

        $rooms = Room::select('id', 'name', 'capacity', 'facilities', 'status')
            ->orderBy('name', 'asc')
            ->get();

        return Inertia::render('Admin/AdminCalendar', [
            'bookings' => $bookings,
            'rooms' => $rooms,
        ]);
    }
}



