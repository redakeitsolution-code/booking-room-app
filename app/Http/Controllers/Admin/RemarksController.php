<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Concerns\FormatsBookings;
use App\Models\Booking;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class RemarksController extends Controller
{
    use FormatsBookings;

    /**
     * Display bookings with additional items (remarks)
     */
    public function index(Request $request): Response
    {
        $filter = $request->query('filter', 'all');
        if (! in_array($filter, ['all', 'pending', 'prepared'], true)) {
            $filter = 'all';
        }

        $query = Booking::with(['room', 'user', 'additionalItems'])
            ->whereHas('additionalItems');

        if ($filter === 'pending') {
            $query->whereHas('additionalItems', fn ($q) => $q->where('is_prepared', false));
        } elseif ($filter === 'prepared') {
            $query->whereDoesntHave('additionalItems', fn ($q) => $q->where('is_prepared', false));
        }

        $bookingsWithRemarks = $query
            ->orderBy('date', 'asc')
            ->orderBy('start_time', 'asc')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Booking $booking) => $this->formatBookingForDisplay($booking));

        return Inertia::render('Admin/Remarks', [
            'bookingsWithRemarks' => $bookingsWithRemarks,
            'filters' => [
                'filter' => $filter,
            ],
        ]);
    }

    /**
     * Toggle is_prepared status of additional item
     */
    public function togglePrepared(\App\Models\AdditionalItem $item)
    {
        try {
            $item->update([
                'is_prepared' => ! $item->is_prepared,
            ]);

            return redirect()
                ->route('admin.remarks')
                ->with('success', 'Status item berhasil diupdate!');
        } catch (\Exception $e) {
            return redirect()
                ->back()
                ->with('error', 'Gagal mengupdate status item: '.$e->getMessage());
        }
    }
}
