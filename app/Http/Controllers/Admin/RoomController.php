<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreRoomRequest;
use App\Http\Requests\Admin\UpdateRoomRequest;
use App\Models\Room;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class RoomController extends Controller
{
    /**
     * Display a listing of rooms.
     */
    public function index(): Response
    {
        $rooms = Room::orderBy('created_at', 'desc')->get()->map(function ($room) {
            if ($room->image) {
                $room->image = asset('storage/' . $room->image);
            }
            return $room;
        });

        return Inertia::render('Admin/ManageRooms', [
            'rooms' => $rooms,
        ]);
    }

    /**
     * Store a newly created room in storage.
     */
    public function store(StoreRoomRequest $request): RedirectResponse
    {
        try {
            $data = $request->validated();

            // Handle image upload
            if ($request->hasFile('image')) {
                $image = $request->file('image');
                $imageName = time() . '_' . uniqid() . '.' . $image->getClientOriginalExtension();
                $imagePath = $image->storeAs('rooms', $imageName, 'public');
                $data['image'] = $imagePath;
            }

            Room::create($data);

            return redirect()
                ->route('admin.rooms')
                ->with('success', 'Ruangan berhasil ditambahkan!');
        } catch (\Exception $e) {
            return redirect()
                ->back()
                ->with('error', 'Gagal menambahkan ruangan: ' . $e->getMessage())
                ->withInput();
        }
    }

    /**
     * Update the specified room in storage.
     */
    public function update(UpdateRoomRequest $request, Room $room): RedirectResponse
    {
        try {
            $data = $request->validated();

            // Handle image upload
            if ($request->hasFile('image')) {
                // Delete old image if exists
                if ($room->image && Storage::disk('public')->exists($room->image)) {
                    Storage::disk('public')->delete($room->image);
                }

                // Upload new image
                $image = $request->file('image');
                $imageName = time() . '_' . uniqid() . '.' . $image->getClientOriginalExtension();
                $imagePath = $image->storeAs('rooms', $imageName, 'public');
                $data['image'] = $imagePath;
            } else {
                // Keep existing image if no new image uploaded
                unset($data['image']);
            }

            $room->update($data);

            return redirect()
                ->route('admin.rooms')
                ->with('success', 'Ruangan berhasil diupdate!');
        } catch (\Exception $e) {
            return redirect()
                ->back()
                ->with('error', 'Gagal mengupdate ruangan: ' . $e->getMessage())
                ->withInput();
        }
    }

    /**
     * Remove the specified room from storage.
     */
    public function destroy(Room $room): RedirectResponse
    {
        try {
            // TODO: Check if room has active bookings when Booking model is implemented
            // $hasActiveBookings = $room->bookings()
            //     ->whereIn('status', ['pending', 'confirmed'])
            //     ->exists();
            //
            // if ($hasActiveBookings) {
            //     return redirect()
            //         ->back()
            //         ->with('error', 'Tidak dapat menghapus ruangan yang memiliki booking aktif!');
            // }

            // Delete image if exists
            if ($room->image && Storage::disk('public')->exists($room->image)) {
                Storage::disk('public')->delete($room->image);
            }

            $room->delete();

            return redirect()
                ->route('admin.rooms')
                ->with('success', 'Ruangan berhasil dihapus!');
        } catch (\Exception $e) {
            return redirect()
                ->back()
                ->with('error', 'Gagal menghapus ruangan: ' . $e->getMessage());
        }
    }

    /**
     * Update room status.
     */
    public function updateStatus(Room $room): RedirectResponse
    {
        try {
            $newStatus = $room->status === 'available' ? 'maintenance' : 'available';
            
            $room->update(['status' => $newStatus]);

            $statusLabel = $newStatus === 'available' ? 'diaktifkan' : 'dimatikan (maintenance)';

            return redirect()
                ->route('admin.rooms')
                ->with('success', "Ruangan berhasil {$statusLabel}!");
        } catch (\Exception $e) {
            return redirect()
                ->back()
                ->with('error', 'Gagal mengupdate status ruangan: ' . $e->getMessage());
        }
    }
}
