<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Concerns\FormatsBookings;
use App\Models\Booking;
use App\Models\Room;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    use FormatsBookings;

    /**
     * Display admin report page
     */
    public function index(Request $request): Response|StreamedResponse
    {
        $query = $this->filteredBookingsQuery(
            Booking::query(),
            $request
        );

        if ($request->query('export') === '1') {
            return $this->exportBookingsCsv(
                $query,
                'laporan-booking-'.now()->format('Y-m-d').'.csv'
            );
        }

        $bookings = $query
            ->with(['room', 'user', 'additionalItems'])
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Booking $booking) => $this->formatBookingForDisplay($booking));

        $stats = [
            'total_bookings' => Booking::count(),
            'total_rooms' => Room::count(),
            'total_users' => User::whereIn('role', ['user', 'sub_admin'])->count(),
            'completed_bookings' => Booking::where('status', 'completed')->count(),
            'cancelled_bookings' => Booking::where('status', 'cancelled')->count(),
            'confirmed_bookings' => Booking::where('status', 'confirmed')->count(),
        ];

        $rooms = Room::query()->orderBy('name')->get(['id', 'name']);

        return Inertia::render('Admin/Report', [
            'bookings' => $bookings,
            'stats' => $stats,
            'rooms' => $rooms,
            'filters' => [
                'start_date' => $request->query('start_date', ''),
                'end_date' => $request->query('end_date', ''),
                'status' => $request->query('status', 'all'),
                'room_id' => $request->query('room_id', 'all'),
            ],
        ]);
    }
}
