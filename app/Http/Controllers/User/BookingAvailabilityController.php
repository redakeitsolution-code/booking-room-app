<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Room;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BookingAvailabilityController extends Controller
{
    /**
     * Check if room is available for booking at specified time.
     */
    public function check(Request $request): JsonResponse
    {
        $request->validate([
            'room_id' => ['required', 'exists:rooms,id'],
            'date' => ['required', 'date'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
        ]);

        $room = Room::findOrFail($request->room_id);

        // Check room status
        if ($room->status !== 'available') {
            return response()->json([
                'available' => false,
                'message' => 'Ruangan tidak tersedia. Status: ' . ($room->status === 'maintenance' ? 'Sedang dalam maintenance' : 'Tidak tersedia'),
            ], 200);
        }

        // Check for time conflicts
        $startTime = $request->start_time . ':00';
        $endTime = $request->end_time . ':00';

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
            ->with('user')
            ->first();

        if ($conflictingBooking) {
            $conflictStart = date('H:i', strtotime($conflictingBooking->start_time));
            $conflictEnd = date('H:i', strtotime($conflictingBooking->end_time));
            
            return response()->json([
                'available' => false,
                'message' => "Ruangan sudah dibooking pada waktu tersebut!\n\nDetail konflik:\n- Ruangan: {$room->name}\n- Tanggal: " . date('d/m/Y', strtotime($request->date)) . "\n- Waktu yang sudah dibooking: {$conflictStart} - {$conflictEnd}\n- Oleh: {$conflictingBooking->user->name}\n\nSilakan pilih waktu lain atau ruangan lain.",
                'conflict' => [
                    'time' => "{$conflictStart} - {$conflictEnd}",
                    'user' => $conflictingBooking->user->name,
                ],
            ], 200);
        }

        return response()->json([
            'available' => true,
            'message' => 'Ruangan tersedia untuk waktu yang dipilih.',
        ], 200);
    }
}
