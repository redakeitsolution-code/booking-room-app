<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use Inertia\Inertia;
use Inertia\Response;

class AllBookingsController extends Controller
{
    /**
     * Display a listing of all bookings.
     */
    public function index(): Response
    {
        $bookings = Booking::with(['user', 'room', 'additionalItems'])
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

        return Inertia::render('Admin/AllBookings', [
            'bookings' => $bookings,
        ]);
    }
}
