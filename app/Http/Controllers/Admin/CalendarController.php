<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Room;
use Inertia\Inertia;

class CalendarController extends Controller
{
    /**
     * Display admin calendar (bookings only)
     */
    public function index()
    {
        $bookings = Booking::with(['room', 'user', 'additional_items'])
            ->orderBy('date', 'asc')
            ->orderBy('start_time', 'asc')
            ->get()
            ->map(function ($booking) {
                $b = $booking->toArray();
                $b['date'] = $booking->date->format('Y-m-d');
                $b['start_time'] = date('H:i', strtotime($booking->start_time));
                $b['end_time'] = date('H:i', strtotime($booking->end_time));
                $b['room'] = $booking->room;
                $b['user'] = $booking->user;
                $b['additional_items'] = $booking->additional_items;

                return $b;
            });

        $calendarItems = $bookings->map(fn ($booking) => [
            'kind' => 'booking',
            'booking' => $booking,
        ])->values()->all();

        $rooms = Room::select('id', 'name', 'capacity', 'facilities', 'status')
            ->orderBy('name', 'asc')
            ->get();

        return Inertia::render('Admin/AdminCalendar', [
            'bookings' => $bookings,
            'calendarItems' => $calendarItems,
            'rooms' => $rooms,
        ]);
    }
}
