<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\Room;
use Inertia\Inertia;
use Inertia\Response;

class RoomController extends Controller
{
    /**
     * Display a listing of available rooms.
     */
    public function index(): Response
    {
        $rooms = Room::where('status', 'available')
            ->orderBy('name', 'asc')
            ->get()
            ->map(function ($room) {
                if ($room->image) {
                    $room->image = asset('storage/' . $room->image);
                }
                return $room;
            });

        $departments = Department::active()
            ->orderBy('code')
            ->get(['code', 'name']);

        return Inertia::render('User/Rooms', [
            'rooms' => $rooms,
            'departments' => $departments,
        ]);
    }
}
