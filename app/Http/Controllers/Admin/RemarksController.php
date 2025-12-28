<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use Inertia\Inertia;

class RemarksController extends Controller
{
    /**
     * Display bookings with additional items (remarks)
     */
    public function index()
    {
        $bookingsWithRemarks = Booking::with(['room', 'user', 'additional_items'])
            ->whereHas('additional_items')
            ->orderBy('date', 'asc')
            ->orderBy('start_time', 'asc')
            ->get();

        return Inertia::render('Admin/Remarks', [
            'bookingsWithRemarks' => $bookingsWithRemarks,
        ]);
    }
}

