<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Http\Concerns\FormatsBookings;
use App\Http\Requests\User\StoreBookingRequest;
use App\Models\Booking;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class BookingController extends Controller
{
    use FormatsBookings;

    /**
     * Display a listing of the user's bookings.
     */
    public function index(Request $request): Response
    {
        $bookings = $this->paginatedBookingsQuery(
            Booking::where('user_id', Auth::id())->with(['room', 'additionalItems']),
            $request
        );

        return Inertia::render('User/MyBookings', [
            'bookings' => $bookings,
            'filters' => [
                'status' => $request->query('status', 'all'),
            ],
        ]);
    }

    /**
     * Store a newly created booking.
     */
    public function store(StoreBookingRequest $request): RedirectResponse
    {
        try {
            $room = \App\Models\Room::findOrFail($request->room_id);
            if ($room->status !== 'available') {
                return redirect()
                    ->back()
                    ->with('error', 'Ruangan tidak tersedia untuk booking. Status ruangan: '.($room->status === 'maintenance' ? 'Sedang dalam maintenance' : 'Tidak tersedia').'.')
                    ->withInput();
            }

            if ($request->participants_count > $room->capacity) {
                return redirect()
                    ->back()
                    ->with('error', "⚠️ Jumlah peserta ({$request->participants_count} orang) melebihi kapasitas ruangan ({$room->capacity} orang).\n\nSilakan:\n- Pilih ruangan lain dengan kapasitas lebih besar, atau\n- Kurangi jumlah peserta sesuai kapasitas ruangan.")
                    ->withInput();
            }

            $startTime = $request->start_time.':00';
            $endTime = $request->end_time.':00';

            $conflictingBooking = Booking::where('room_id', $request->room_id)
                ->where('date', $request->date)
                ->where('status', '!=', 'cancelled')
                ->where(function ($query) use ($startTime, $endTime) {
                    $query->where(function ($q) use ($startTime, $endTime) {
                        $q->where('start_time', '<=', $startTime)
                            ->where('end_time', '>', $startTime);
                    })->orWhere(function ($q) use ($startTime, $endTime) {
                        $q->where('start_time', '<', $endTime)
                            ->where('end_time', '>=', $endTime);
                    })->orWhere(function ($q) use ($startTime, $endTime) {
                        $q->where('start_time', '>=', $startTime)
                            ->where('end_time', '<=', $endTime);
                    })->orWhere(function ($q) use ($startTime, $endTime) {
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
                'start_time' => $request->start_time.':00',
                'end_time' => $request->end_time.':00',
                'status' => 'confirmed',
                'participants_list' => $request->participants_list,
                'purpose' => $request->purpose,
                'remarks' => $request->remarks,
            ]);

            if ($request->has('additional_items') && is_array($request->additional_items)) {
                foreach ($request->additional_items as $item) {
                    if (! empty($item['item_name'])) {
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
                ->with('error', 'Gagal membuat booking: '.$e->getMessage())
                ->withInput();
        }
    }

    /**
     * Cancel a booking.
     */
    public function cancel(Booking $booking): RedirectResponse
    {
        try {
            if ($booking->user_id !== Auth::id()) {
                return redirect()
                    ->back()
                    ->with('error', 'Anda tidak memiliki izin untuk membatalkan booking ini.');
            }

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
                ->with('error', 'Gagal membatalkan booking: '.$e->getMessage());
        }
    }
}
