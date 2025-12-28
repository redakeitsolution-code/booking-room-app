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

    // User Bookings
    Route::get('/my-bookings', [\App\Http\Controllers\User\BookingController::class, 'index'])->name('user.my-bookings');
    Route::post('/bookings/check-availability', [\App\Http\Controllers\User\BookingAvailabilityController::class, 'check'])->name('user.bookings.check');
    Route::post('/bookings', [\App\Http\Controllers\User\BookingController::class, 'store'])->name('user.bookings.store');
    Route::post('/bookings/{booking}/cancel', [\App\Http\Controllers\User\BookingController::class, 'cancel'])->name('user.bookings.cancel');

    // User Rooms
    Route::get('/rooms', [\App\Http\Controllers\User\RoomController::class, 'index'])->name('user.rooms');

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

    Route::get('/bookings', [\App\Http\Controllers\Admin\AllBookingsController::class, 'index'])->name('admin.bookings');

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

    // Room Management Routes
    Route::get('/rooms', [\App\Http\Controllers\Admin\RoomController::class, 'index'])->name('admin.rooms');
    Route::post('/rooms', [\App\Http\Controllers\Admin\RoomController::class, 'store'])->name('admin.rooms.store');
    Route::put('/rooms/{room}', [\App\Http\Controllers\Admin\RoomController::class, 'update'])->name('admin.rooms.update');
    Route::delete('/rooms/{room}', [\App\Http\Controllers\Admin\RoomController::class, 'destroy'])->name('admin.rooms.destroy');
    Route::post('/rooms/{room}/status', [\App\Http\Controllers\Admin\RoomController::class, 'updateStatus'])->name('admin.rooms.status');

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

    // Booking Management Routes
    Route::post('/bookings/{booking}/cancel', [\App\Http\Controllers\Admin\BookingController::class, 'cancel'])->name('admin.bookings.cancel');

    Route::post('/additional-items/{id}/mark-prepared', function ($id) {
        return back()->with('success', 'Item marked as prepared');
    });
});

// Booking actions for users - Protected by auth middleware
Route::middleware(['auth'])->group(function () {
    Route::post('/bookings/{id}/cancel', function ($id) {
        return back()->with('success', 'Booking cancelled');
    });
});
