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
            ->get()
            ->map(function ($booking) {
                // Format date for display
                $booking->date = $booking->date->format('Y-m-d');
                // Ensure time is in H:i format
                $booking->start_time = date('H:i', strtotime($booking->start_time));
                $booking->end_time = date('H:i', strtotime($booking->end_time));
                return $booking;
            });

        return Inertia::render('Admin/Remarks', [
            'bookingsWithRemarks' => $bookingsWithRemarks,
        ]);
    }

    /**
     * Toggle is_prepared status of additional item
     */
    public function togglePrepared(\App\Models\AdditionalItem $item)
    {
        try {
            $item->update([
                'is_prepared' => !$item->is_prepared
            ]);

            return redirect()
                ->route('admin.remarks')
                ->with('success', 'Status item berhasil diupdate!');
        } catch (\Exception $e) {
            return redirect()
                ->back()
                ->with('error', 'Gagal mengupdate status item: ' . $e->getMessage());
        }
    }
}



