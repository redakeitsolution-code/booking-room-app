<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Room;
use Inertia\Inertia;

class CalendarController extends Controller
{
    /**
     * Display user calendar (bookings only)
     */
    public function index()
    {
        $bookings = Booking::with(['room', 'user', 'additional_items'])
            ->orderBy('date', 'asc')
            ->orderBy('start_time', 'asc')
            ->get()
            ->map(function ($booking) {
                $booking->date = $booking->date->format('Y-m-d');
                $booking->start_time = date('H:i', strtotime($booking->start_time));
                $booking->end_time = date('H:i', strtotime($booking->end_time));

                return $booking;
            });

        $calendarItems = $bookings->map(fn ($booking) => [
            'kind' => 'booking',
            'booking' => $booking,
        ])->values()->all();

        $rooms = Room::select('id', 'name', 'capacity', 'facilities', 'status')
            ->orderBy('name', 'asc')
            ->get();

        return Inertia::render('User/Calendar', [
            'bookings' => $bookings,
            'calendarItems' => $calendarItems,
            'rooms' => $rooms,
        ]);
    }
}
