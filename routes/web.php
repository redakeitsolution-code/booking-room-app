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

// Logout and Panel Switch - Only accessible when authenticated
Route::middleware('auth')->group(function () {
    Route::post('/logout', [\App\Http\Controllers\Auth\LoginController::class, 'logout'])->name('logout');

    // Panel Switch (only for admin)
    Route::post('/switch-to-admin', [\App\Http\Controllers\PanelSwitchController::class, 'switchToAdmin'])->name('switch.to.admin');
    Route::post('/switch-to-user', [\App\Http\Controllers\PanelSwitchController::class, 'switchToUser'])->name('switch.to.user');
});

// User Routes - Protected by auth middleware
Route::middleware(['auth'])->group(function () {
    Route::get('/dashboard', [\App\Http\Controllers\User\DashboardController::class, 'index'])->name('user.dashboard');

    // User Bookings
    Route::get('/my-bookings', [\App\Http\Controllers\User\BookingController::class, 'index'])->name('user.my-bookings');
    Route::post('/bookings/check-availability', [\App\Http\Controllers\User\BookingAvailabilityController::class, 'check'])->name('user.bookings.check');
    Route::post('/bookings', [\App\Http\Controllers\User\BookingController::class, 'store'])->name('user.bookings.store');
    Route::post('/bookings/{booking}/cancel', [\App\Http\Controllers\User\BookingController::class, 'cancel'])->name('user.bookings.cancel');

    // User Rooms
    Route::get('/rooms', [\App\Http\Controllers\User\RoomController::class, 'index'])->name('user.rooms');

    Route::get('/calendar', [\App\Http\Controllers\User\CalendarController::class, 'index'])->name('user.calendar');

    Route::get('/report', [\App\Http\Controllers\User\ReportController::class, 'index'])->name('user.report');

    // Voucher Saya (semua user). Form penyelesaian & foto juga dipakai Admin/Sub Admin; aksesnya dicek VoucherRequestPolicy.
    Route::get('/vouchers', [\App\Http\Controllers\User\VoucherController::class, 'index'])->name('user.vouchers.index');
    Route::post('/vouchers', [\App\Http\Controllers\User\VoucherController::class, 'store'])->name('user.vouchers.store');
    Route::post('/vouchers/{voucherRequest}/cancel', [\App\Http\Controllers\User\VoucherController::class, 'cancel'])->name('user.vouchers.cancel');
    Route::post('/vouchers/{voucherRequest}/complete', [\App\Http\Controllers\User\VoucherController::class, 'complete'])->name('user.vouchers.complete');
    Route::get('/vouchers/{voucherRequest}/photo', [\App\Http\Controllers\User\VoucherController::class, 'photo'])->name('user.vouchers.photo');
});

// User Events Routes
Route::middleware(['auth', 'events.access:view'])->group(function () {
    Route::get('/events', [\App\Http\Controllers\User\EventController::class, 'index'])->name('user.events.index');
    Route::get('/events/history', [\App\Http\Controllers\User\EventController::class, 'history'])->name('user.events.history');
    Route::get('/events/calendar', [\App\Http\Controllers\User\EventCalendarController::class, 'index'])->name('user.events.calendar');
    Route::get('/events/{event}', [\App\Http\Controllers\User\EventController::class, 'show'])->name('user.events.show');
});

Route::middleware(['auth', 'events.access:participate'])->group(function () {
    Route::post('/event-batches/{batch}/enroll', [\App\Http\Controllers\User\EventEnrollmentController::class, 'enroll'])->name('user.event-batches.enroll');
    Route::post('/event-batches/{batch}/cancel-enrollment', [\App\Http\Controllers\User\EventEnrollmentController::class, 'cancel'])->name('user.event-batches.cancel-enrollment');
});

// Admin Routes - Protected by auth and admin middleware
Route::middleware(['auth', 'admin'])->prefix('admin')->group(function () {
    Route::get('/dashboard', [\App\Http\Controllers\Admin\DashboardController::class, 'index'])->name('admin.dashboard');

    Route::get('/bookings', [\App\Http\Controllers\Admin\AllBookingsController::class, 'index'])->name('admin.bookings');

    Route::get('/remarks', [\App\Http\Controllers\Admin\RemarksController::class, 'index'])->name('admin.remarks');
    Route::post('/additional-items/{item}/toggle-prepared', [\App\Http\Controllers\Admin\RemarksController::class, 'togglePrepared'])->name('admin.additional-items.toggle-prepared');

    // Room Management Routes
    Route::get('/rooms', [\App\Http\Controllers\Admin\RoomController::class, 'index'])->name('admin.rooms');
    Route::post('/rooms', [\App\Http\Controllers\Admin\RoomController::class, 'store'])->name('admin.rooms.store');
    Route::put('/rooms/{room}', [\App\Http\Controllers\Admin\RoomController::class, 'update'])->name('admin.rooms.update');
    Route::delete('/rooms/{room}', [\App\Http\Controllers\Admin\RoomController::class, 'destroy'])->name('admin.rooms.destroy');
    Route::post('/rooms/{room}/status', [\App\Http\Controllers\Admin\RoomController::class, 'updateStatus'])->name('admin.rooms.status');

    Route::get('/calendar', [\App\Http\Controllers\Admin\CalendarController::class, 'index'])->name('admin.calendar');

    Route::get('/report', [\App\Http\Controllers\Admin\ReportController::class, 'index'])->name('admin.report');

    // User Management Routes
    Route::get('/users', [\App\Http\Controllers\Admin\UserController::class, 'index'])->name('admin.users');
    Route::post('/users', [\App\Http\Controllers\Admin\UserController::class, 'store'])->name('admin.users.store');
    Route::put('/users/{user}', [\App\Http\Controllers\Admin\UserController::class, 'update'])->name('admin.users.update');
    Route::delete('/users/{user}', [\App\Http\Controllers\Admin\UserController::class, 'destroy'])->name('admin.users.destroy');

    // Department Master Routes
    Route::get('/departments', [\App\Http\Controllers\Admin\DepartmentController::class, 'index'])->name('admin.departments.index');
    Route::post('/departments', [\App\Http\Controllers\Admin\DepartmentController::class, 'store'])->name('admin.departments.store');
    Route::put('/departments/{department}', [\App\Http\Controllers\Admin\DepartmentController::class, 'update'])->name('admin.departments.update');
    Route::delete('/departments/{department}', [\App\Http\Controllers\Admin\DepartmentController::class, 'destroy'])->name('admin.departments.destroy');

    // Voucher: periode & kuota (Admin saja)
    Route::get('/voucher-periods', [\App\Http\Controllers\Admin\VoucherPeriodController::class, 'index'])->name('admin.voucher-periods.index');
    Route::post('/voucher-periods', [\App\Http\Controllers\Admin\VoucherPeriodController::class, 'store'])->name('admin.voucher-periods.store');
    Route::put('/voucher-periods/{voucherPeriod}', [\App\Http\Controllers\Admin\VoucherPeriodController::class, 'update'])->name('admin.voucher-periods.update');
    Route::delete('/voucher-periods/{voucherPeriod}', [\App\Http\Controllers\Admin\VoucherPeriodController::class, 'destroy'])->name('admin.voucher-periods.destroy');

    // Voucher: pecahan elektrik & pilihan kartu laporan (Admin saja)
    Route::get('/voucher-denominations', [\App\Http\Controllers\Admin\VoucherDenominationController::class, 'index'])->name('admin.voucher-denominations.index');
    Route::post('/voucher-denominations', [\App\Http\Controllers\Admin\VoucherDenominationController::class, 'store'])->name('admin.voucher-denominations.store');
    Route::put('/voucher-denominations/{voucherDenomination}', [\App\Http\Controllers\Admin\VoucherDenominationController::class, 'update'])->name('admin.voucher-denominations.update');
    Route::delete('/voucher-denominations/{voucherDenomination}', [\App\Http\Controllers\Admin\VoucherDenominationController::class, 'destroy'])->name('admin.voucher-denominations.destroy');
    Route::put('/voucher-report/cards', [\App\Http\Controllers\Admin\VoucherReportController::class, 'updateCards'])->name('admin.voucher-report.cards');

    // Booking Management Routes
    Route::post('/bookings/{booking}/cancel', [\App\Http\Controllers\Admin\BookingController::class, 'cancel'])->name('admin.bookings.cancel');
});

// Events management - admin OR users with events_access=manage
Route::middleware(['auth', 'events.manage'])->prefix('admin')->group(function () {
    Route::get('/event-classifications', [\App\Http\Controllers\Admin\EventClassificationController::class, 'index'])->name('admin.event-classifications.index');
    Route::post('/event-classifications', [\App\Http\Controllers\Admin\EventClassificationController::class, 'store'])->name('admin.event-classifications.store');
    Route::put('/event-classifications/{eventClassification}', [\App\Http\Controllers\Admin\EventClassificationController::class, 'update'])->name('admin.event-classifications.update');
    Route::delete('/event-classifications/{eventClassification}', [\App\Http\Controllers\Admin\EventClassificationController::class, 'destroy'])->name('admin.event-classifications.destroy');

    Route::get('/events', [\App\Http\Controllers\Admin\EventController::class, 'index'])->name('admin.events.index');
    Route::get('/events/calendar', [\App\Http\Controllers\Admin\EventCalendarController::class, 'index'])->name('admin.events.calendar');
    Route::get('/events/create', [\App\Http\Controllers\Admin\EventController::class, 'create'])->name('admin.events.create');
    Route::post('/events', [\App\Http\Controllers\Admin\EventController::class, 'store'])->name('admin.events.store');
    Route::get('/events/{event}/edit', [\App\Http\Controllers\Admin\EventController::class, 'edit'])->name('admin.events.edit');
    Route::put('/events/{event}', [\App\Http\Controllers\Admin\EventController::class, 'update'])->name('admin.events.update');
    Route::delete('/events/{event}', [\App\Http\Controllers\Admin\EventController::class, 'destroy'])->name('admin.events.destroy');
    Route::get('/events/{event}/participants', [\App\Http\Controllers\Admin\EventController::class, 'participants'])->name('admin.events.participants');
    Route::post('/events/{event}/batches', [\App\Http\Controllers\Admin\EventBatchController::class, 'store'])->name('admin.events.batches.store');
    Route::put('/event-batches/{batch}', [\App\Http\Controllers\Admin\EventBatchController::class, 'update'])->name('admin.event-batches.update');
    Route::delete('/event-batches/{batch}', [\App\Http\Controllers\Admin\EventBatchController::class, 'destroy'])->name('admin.event-batches.destroy');
    Route::post('/event-enrollments/{event_enrollment}/cancel', [\App\Http\Controllers\Admin\EventEnrollmentAdminController::class, 'cancel'])->name('admin.event-enrollments.cancel');
});

// Voucher management - Admin (semua departemen) OR Sub Admin (departemen yang dipegang)
Route::middleware(['auth', 'voucher.manage'])->prefix('admin')->group(function () {
    Route::get('/voucher-requests', [\App\Http\Controllers\Admin\VoucherRequestController::class, 'index'])->name('admin.voucher-requests.index');
    Route::post('/voucher-requests/{voucherRequest}/validate', [\App\Http\Controllers\Admin\VoucherRequestController::class, 'approve'])->name('admin.voucher-requests.validate');
    Route::post('/voucher-requests/{voucherRequest}/cancel', [\App\Http\Controllers\Admin\VoucherRequestController::class, 'cancel'])->name('admin.voucher-requests.cancel');
    Route::get('/voucher-report', [\App\Http\Controllers\Admin\VoucherReportController::class, 'index'])->name('admin.voucher-report');
});

// Booking actions for users - Protected by auth middleware
Route::middleware(['auth'])->group(function () {
    Route::post('/bookings/{id}/cancel', function ($id) {
        return back()->with('success', 'Booking cancelled');
    });
});
