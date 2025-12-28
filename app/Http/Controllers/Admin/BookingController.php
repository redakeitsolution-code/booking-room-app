<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use Illuminate\Http\RedirectResponse;

class BookingController extends Controller
{
    /**
     * Cancel a booking (Admin only).
     */
    public function cancel(Booking $booking): RedirectResponse
    {
        try {
            // Check if booking can be cancelled
            if ($booking->status === 'cancelled') {
                return redirect()
                    ->back()
                    ->with('error', 'Booking ini sudah dibatalkan.');
            }

            if ($booking->status === 'completed') {
                return redirect()
                    ->back()
                    ->with('error', 'Booking yang sudah selesai tidak dapat dibatalkan.');
            }

            $booking->update(['status' => 'cancelled']);

            return redirect()
                ->back()
                ->with('success', 'Booking berhasil dibatalkan.');
        } catch (\Exception $e) {
            return redirect()
                ->back()
                ->with('error', 'Gagal membatalkan booking: ' . $e->getMessage());
        }
    }
}
