<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\EventEnrollment;
use App\Models\Room;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class CalendarController extends Controller
{
    /**
     * Display user calendar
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

        $eventItems = EventEnrollment::query()
            ->where('user_id', Auth::id())
            ->whereIn('status', ['confirmed', 'waitlisted'])
            ->with(['batch.event'])
            ->get()
            ->map(function (EventEnrollment $e) {
                $b = $e->batch;
                $ev = $b->event;

                return [
                    'kind' => 'event',
                    'calendar_key' => 'e-'.$e->id,
                    'batch_id' => $b->id,
                    'enrollment_id' => $e->id,
                    'date' => $b->sessionDateYmd(),
                    'start_time' => substr((string) $b->start_time, 0, 5),
                    'end_time' => substr((string) $b->end_time, 0, 5),
                    'title' => $b->name,
                    'subtitle' => $ev->title,
                    'enrollment_status' => $e->status,
                    'material' => $b->material,
                    'specialty' => $b->specialty,
                    'sessions_count' => $b->sessions_count,
                ];
            });

        $bookingItems = $bookings->map(fn ($booking) => [
            'kind' => 'booking',
            'booking' => $booking,
        ])->values()->all();

        $calendarItems = array_merge($bookingItems, $eventItems->all());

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
