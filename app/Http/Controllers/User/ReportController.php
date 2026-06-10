<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Http\Concerns\FormatsBookings;
use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class ReportController extends Controller
{
    use FormatsBookings;

    /**
     * Display user report page
     */
    public function index(Request $request): Response
    {
        $userId = Auth::id();

        $bookings = $this->filteredBookingsQuery(
            Booking::where('user_id', $userId),
            $request
        )
            ->with(['room', 'additionalItems'])
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Booking $booking) => $this->formatBookingForDisplay($booking));

        $stats = [
            'total_bookings' => Booking::where('user_id', $userId)->count(),
            'confirmed_bookings' => Booking::where('user_id', $userId)
                ->where('status', 'confirmed')
                ->count(),
            'cancelled_bookings' => Booking::where('user_id', $userId)
                ->where('status', 'cancelled')
                ->count(),
            'completed_bookings' => Booking::where('user_id', $userId)
                ->where('status', 'completed')
                ->count(),
        ];

        return Inertia::render('User/Report', [
            'bookings' => $bookings,
            'stats' => $stats,
            'filters' => [
                'start_date' => $request->query('start_date', ''),
                'end_date' => $request->query('end_date', ''),
                'status' => $request->query('status', 'all'),
            ],
        ]);
    }
}
