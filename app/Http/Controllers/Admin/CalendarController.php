<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\EventBatch;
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
                $booking->date = $booking->date->format('Y-m-d');
                $booking->start_time = date('H:i', strtotime($booking->start_time));
                $booking->end_time = date('H:i', strtotime($booking->end_time));

                return $booking;
            });

        $batchItems = EventBatch::query()
            ->with(['event'])
            ->withCount(['enrollments as confirmed_count' => fn ($q) => $q->where('status', 'confirmed')])
            ->orderBy('session_date')
            ->orderBy('start_time')
            ->get()
            ->map(function (EventBatch $b) {
                $ev = $b->event;

                return [
                    'kind' => 'event',
                    'calendar_key' => 'batch-'.$b->id,
                    'batch_id' => $b->id,
                    'enrollment_id' => null,
                    'date' => $b->sessionDateYmd(),
                    'start_time' => substr((string) $b->start_time, 0, 5),
                    'end_time' => substr((string) $b->end_time, 0, 5),
                    'title' => $b->name,
                    'subtitle' => $ev->title,
                    'enrollment_status' => null,
                    'material' => $b->material,
                    'specialty' => $b->specialty,
                    'sessions_count' => $b->sessions_count,
                    'confirmed_count' => (int) $b->confirmed_count,
                    'max_participants' => $b->max_participants,
                    'is_unlimited' => $b->max_participants === null,
                ];
            });

        $bookingItems = $bookings->map(fn ($booking) => [
            'kind' => 'booking',
            'booking' => $booking,
        ])->values()->all();

        $calendarItems = array_merge($bookingItems, $batchItems->all());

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
