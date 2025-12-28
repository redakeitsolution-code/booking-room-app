<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Http\Requests\User\StoreBookingRequest;
use App\Models\Booking;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class BookingController extends Controller
{
    /**
     * Display a listing of the user's bookings.
     */
    public function index(): Response
    {
        $bookings = Booking::where('user_id', Auth::id())
            ->with(['room', 'additionalItems'])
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

        return Inertia::render('User/MyBookings', [
            'bookings' => $bookings,
        ]);
    }

    /**
     * Store a newly created booking.
     */
    public function store(StoreBookingRequest $request): RedirectResponse
    {
        try {
            // Check if room is available
            $room = \App\Models\Room::findOrFail($request->room_id);
            if ($room->status !== 'available') {
                return redirect()
                    ->back()
                    ->with('error', 'Ruangan tidak tersedia untuk booking. Status ruangan: ' . ($room->status === 'maintenance' ? 'Sedang dalam maintenance' : 'Tidak tersedia') . '.')
                    ->withInput();
            }

            // Check participants count vs room capacity
            if ($request->participants_count > $room->capacity) {
                return redirect()
                    ->back()
                    ->with('error', "⚠️ Jumlah peserta ({$request->participants_count} orang) melebihi kapasitas ruangan ({$room->capacity} orang).\n\nSilakan:\n- Pilih ruangan lain dengan kapasitas lebih besar, atau\n- Kurangi jumlah peserta sesuai kapasitas ruangan.")
                    ->withInput();
            }

            // Check for time conflicts - more accurate validation
            $startTime = $request->start_time . ':00';
            $endTime = $request->end_time . ':00';

            $conflictingBooking = Booking::where('room_id', $request->room_id)
                ->where('date', $request->date)
                ->where('status', '!=', 'cancelled')
                ->where(function ($query) use ($startTime, $endTime) {
                    // Check if new booking overlaps with existing booking
                    $query->where(function ($q) use ($startTime, $endTime) {
                        // New booking starts during existing booking
                        $q->where('start_time', '<=', $startTime)
                          ->where('end_time', '>', $startTime);
                    })->orWhere(function ($q) use ($startTime, $endTime) {
                        // New booking ends during existing booking
                        $q->where('start_time', '<', $endTime)
                          ->where('end_time', '>=', $endTime);
                    })->orWhere(function ($q) use ($startTime, $endTime) {
                        // New booking completely contains existing booking
                        $q->where('start_time', '>=', $startTime)
                          ->where('end_time', '<=', $endTime);
                    })->orWhere(function ($q) use ($startTime, $endTime) {
                        // Existing booking completely contains new booking
                        $q->where('start_time', '<=', $startTime)
                          ->where('end_time', '>=', $endTime);
                    });
                })
                ->first();

            if ($conflictingBooking) {
                $conflictStart = date('H:i', strtotime($conflictingBooking->start_time));
                $conflictEnd = date('H:i', strtotime($conflictingBooking->end_time));
                $conflictDate = date('d/m/Y', strtotime($request->date));
                
                return redirect()
                    ->back()
                    ->with('error', "⚠️ KONFLIK WAKTU BOOKING!\n\nRuangan sudah dibooking pada waktu tersebut.\n\n📋 Detail Konflik:\n• Ruangan: {$room->name}\n• Tanggal: {$conflictDate}\n• Waktu yang sudah dibooking: {$conflictStart} - {$conflictEnd}\n• Dibooking oleh: {$conflictingBooking->user->name}\n\n💡 Solusi:\n• Pilih waktu lain yang tidak bentrok\n• Atau pilih ruangan lain yang tersedia")
                    ->withInput();
            }

            $booking = Booking::create([
                'user_id' => Auth::id(),
                'booker_name' => $request->booker_name,
                'department' => $request->department,
                'room_id' => $request->room_id,
                'participants_count' => $request->participants_count,
                'title' => $request->title,
                'description' => $request->description,
                'date' => $request->date,
                'start_time' => $request->start_time . ':00', // Add seconds
                'end_time' => $request->end_time . ':00', // Add seconds
                'status' => 'confirmed', // Auto confirmed - no approval needed
                'participants_list' => $request->participants_list,
                'purpose' => $request->purpose,
                'remarks' => $request->remarks,
            ]);

            // Create additional items if provided
            if ($request->has('additional_items') && is_array($request->additional_items)) {
                foreach ($request->additional_items as $item) {
                    if (!empty($item['item_name'])) {
                        \App\Models\AdditionalItem::create([
                            'booking_id' => $booking->id,
                            'item_name' => $item['item_name'],
                            'quantity' => $item['quantity'] ?? 1,
                            'notes' => $item['notes'] ?? null,
                        ]);
                    }
                }
            }

            return redirect()
                ->route('user.my-bookings')
                ->with('success', 'Booking berhasil dibuat!');
        } catch (\Exception $e) {
            return redirect()
                ->back()
                ->with('error', 'Gagal membuat booking: ' . $e->getMessage())
                ->withInput();
        }
    }

    /**
     * Cancel a booking.
     */
    public function cancel(Booking $booking): RedirectResponse
    {
        try {
            // Check if user owns the booking
            if ($booking->user_id !== Auth::id()) {
                return redirect()
                    ->back()
                    ->with('error', 'Anda tidak memiliki izin untuk membatalkan booking ini.');
            }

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
                ->route('user.my-bookings')
                ->with('success', 'Booking berhasil dibatalkan.');
        } catch (\Exception $e) {
            return redirect()
                ->back()
                ->with('error', 'Gagal membatalkan booking: ' . $e->getMessage());
        }
    }
}
