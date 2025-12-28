<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Redirect root to login
Route::get('/', function () {
    return redirect('/login');
});

// Auth Routes - Only accessible when not authenticated
Route::middleware('guest')->group(function () {
    Route::get('/login', [\App\Http\Controllers\Auth\LoginController::class, 'showLoginForm'])->name('login');
    Route::post('/login', [\App\Http\Controllers\Auth\LoginController::class, 'login']);
});

// Logout - Only accessible when authenticated
Route::middleware('auth')->group(function () {
    Route::post('/logout', [\App\Http\Controllers\Auth\LoginController::class, 'logout'])->name('logout');
});

// User Routes - Protected by auth middleware
Route::middleware(['auth'])->group(function () {
    Route::get('/dashboard', function () {
        return Inertia::render('User/Dashboard', [
            'stats' => [
                'my_bookings' => 5,
                'confirmed_bookings' => 3,
                'today_bookings' => 1,
                'total_rooms' => 8,
            ],
            'upcomingBookings' => [
                [
                    'id' => 1,
                    'title' => 'Meeting Tim Marketing',
                    'date' => '2024-01-15',
                    'start_time' => '09:00',
                    'end_time' => '11:00',
                    'status' => 'confirmed',
                    'room' => ['name' => 'Ruang Meeting A'],
                ],
            ],
        ]);
    })->name('user.dashboard');

    Route::get('/my-bookings', function () {
        return Inertia::render('User/MyBookings', [
            'bookings' => [
                [
                    'id' => 1,
                    'title' => 'Meeting Tim Marketing',
                    'description' => 'Diskusi strategi marketing Q1',
                    'date' => '2024-01-15',
                    'start_time' => '09:00',
                    'end_time' => '11:00',
                    'status' => 'confirmed',
                    'participants' => 'John Doe, Jane Smith, Bob Wilson',
                    'purpose' => 'Perencanaan Strategi',
                    'room' => ['name' => 'Ruang Meeting A'],
                    'additional_items' => [],
                ],
            ],
        ]);
    })->name('user.bookings');

    Route::get('/rooms', function () {
        return Inertia::render('User/Rooms', [
            'rooms' => [
                [
                    'id' => 1,
                    'name' => 'Ruang Meeting A',
                    'capacity' => 10,
                    'facilities' => 'Projector, Whiteboard, AC, WiFi',
                    'status' => 'available',
                ],
                [
                    'id' => 2,
                    'name' => 'Ruang Meeting B',
                    'capacity' => 8,
                    'facilities' => 'TV Display, Whiteboard, AC, WiFi',
                    'status' => 'available',
                ],
            ],
        ]);
    })->name('user.rooms');

    Route::get('/calendar', function () {
        return Inertia::render('User/Calendar', [
            'bookings' => [
                [
                    'id' => 1,
                    'title' => 'Meeting Tim Marketing',
                    'date' => '2024-01-15',
                    'start_time' => '09:00',
                    'end_time' => '11:00',
                    'status' => 'confirmed',
                    'room' => ['name' => 'Ruang Meeting A'],
                ],
            ],
        ]);
    })->name('user.calendar');
});

// Admin Routes - Protected by auth and admin middleware
Route::middleware(['auth', 'admin'])->prefix('admin')->group(function () {
    Route::get('/dashboard', function () {
        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'total_bookings' => 25,
                'active_bookings' => 10,
                'pending_remarks' => 3,
                'total_rooms' => 8,
                'today_bookings' => 5,
                'confirmed_bookings' => 15,
            ],
            'recentBookings' => [
                [
                    'id' => 1,
                    'title' => 'Meeting Tim Marketing',
                    'date' => '2024-01-15',
                    'start_time' => '09:00',
                    'end_time' => '11:00',
                    'status' => 'confirmed',
                    'room' => ['name' => 'Ruang Meeting A'],
                    'user' => ['name' => 'John Doe', 'email' => 'john@example.com'],
                ],
            ],
        ]);
    })->name('admin.dashboard');

    Route::get('/bookings', function () {
        return Inertia::render('Admin/AllBookings', [
            'bookings' => [
                [
                    'id' => 1,
                    'title' => 'Meeting Tim Marketing',
                    'description' => 'Diskusi strategi marketing Q1',
                    'date' => '2024-01-15',
                    'start_time' => '09:00',
                    'end_time' => '11:00',
                    'status' => 'pending',
                    'participants' => 'John Doe, Jane Smith',
                    'purpose' => 'Perencanaan Strategi',
                    'room' => ['name' => 'Ruang Meeting A'],
                    'user' => ['name' => 'John Doe', 'email' => 'john@example.com'],
                    'additional_items' => [],
                ],
            ],
        ]);
    })->name('admin.bookings');

    Route::get('/remarks', function () {
        return Inertia::render('Admin/Remarks', [
            'bookingsWithRemarks' => [
                [
                    'id' => 1,
                    'title' => 'Meeting Presentasi Client',
                    'date' => '2024-01-15',
                    'start_time' => '14:00',
                    'end_time' => '16:00',
                    'room' => ['name' => 'Ruang Meeting A'],
                    'user' => ['name' => 'John Doe', 'email' => 'john@example.com'],
                    'additional_items' => [
                        [
                            'id' => 1,
                            'booking_id' => 1,
                            'item_name' => 'Projector HDMI',
                            'quantity' => 1,
                            'notes' => 'Untuk presentasi',
                            'is_prepared' => false,
                        ],
                        [
                            'id' => 2,
                            'booking_id' => 1,
                            'item_name' => 'Snack & Coffee',
                            'quantity' => 10,
                            'notes' => null,
                            'is_prepared' => false,
                        ],
                    ],
                ],
            ],
        ]);
    })->name('admin.remarks');

    Route::get('/rooms', function () {
        return Inertia::render('Admin/ManageRooms', [
            'rooms' => [
                [
                    'id' => 1,
                    'name' => 'Ruang Meeting A',
                    'capacity' => 10,
                    'facilities' => 'Projector, Whiteboard, AC, WiFi',
                    'status' => 'available',
                ],
                [
                    'id' => 2,
                    'name' => 'Ruang Meeting B',
                    'capacity' => 8,
                    'facilities' => 'TV Display, Whiteboard, AC, WiFi',
                    'status' => 'maintenance',
                ],
            ],
        ]);
    })->name('admin.rooms');

    Route::get('/calendar', function () {
        return Inertia::render('Admin/AdminCalendar', [
            'bookings' => [
                [
                    'id' => 1,
                    'title' => 'Meeting Tim Marketing',
                    'description' => 'Diskusi strategi marketing',
                    'date' => '2024-01-15',
                    'start_time' => '09:00',
                    'end_time' => '11:00',
                    'status' => 'confirmed',
                    'room' => ['name' => 'Ruang Meeting A', 'id' => 1],
                    'room_id' => 1,
                    'user' => ['name' => 'John Doe', 'email' => 'john@example.com'],
                    'additional_items' => [],
                ],
            ],
            'rooms' => [
                ['id' => 1, 'name' => 'Ruang Meeting A', 'capacity' => 10, 'facilities' => 'Projector, Whiteboard', 'status' => 'available'],
                ['id' => 2, 'name' => 'Ruang Meeting B', 'capacity' => 8, 'facilities' => 'TV Display', 'status' => 'available'],
            ],
        ]);
    })->name('admin.calendar');

    // User Management Routes
    Route::get('/users', [\App\Http\Controllers\Admin\UserController::class, 'index'])->name('admin.users');
    Route::post('/users', [\App\Http\Controllers\Admin\UserController::class, 'store'])->name('admin.users.store');
    Route::put('/users/{user}', [\App\Http\Controllers\Admin\UserController::class, 'update'])->name('admin.users.update');
    Route::delete('/users/{user}', [\App\Http\Controllers\Admin\UserController::class, 'destroy'])->name('admin.users.destroy');

    // Action routes (to be implemented)
    Route::post('/bookings/{id}/approve', function ($id) {
        return back()->with('success', 'Booking approved');
    });

    Route::post('/bookings/{id}/cancel', function ($id) {
        return back()->with('success', 'Booking cancelled');
    });

    Route::post('/additional-items/{id}/mark-prepared', function ($id) {
        return back()->with('success', 'Item marked as prepared');
    });

    Route::post('/rooms/{id}/status', function ($id) {
        return back()->with('success', 'Room status updated');
    });

    Route::delete('/rooms/{id}', function ($id) {
        return back()->with('success', 'Room deleted');
    });
});

// Booking actions for users - Protected by auth middleware
Route::middleware(['auth'])->group(function () {
    Route::post('/bookings/{id}/cancel', function ($id) {
        return back()->with('success', 'Booking cancelled');
    });
});
