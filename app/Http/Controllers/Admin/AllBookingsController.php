<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Concerns\FormatsBookings;
use App\Models\Booking;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AllBookingsController extends Controller
{
    use FormatsBookings;

    /**
     * Display a listing of all bookings.
     */
    public function index(Request $request): Response
    {
        $bookings = $this->paginatedBookingsQuery(
            Booking::with(['user', 'room', 'additionalItems']),
            $request
        );

        return Inertia::render('Admin/AllBookings', [
            'bookings' => $bookings,
            'filters' => [
                'status' => $request->query('status', 'all'),
                'search' => $request->query('search', ''),
            ],
        ]);
    }
}
