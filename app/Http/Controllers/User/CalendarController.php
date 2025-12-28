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
            ->get();

        return Inertia::render('User/Calendar', [
            'bookings' => $bookings,
        ]);
    }
}

