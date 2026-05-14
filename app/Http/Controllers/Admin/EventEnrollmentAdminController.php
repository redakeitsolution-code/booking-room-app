<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EventEnrollment;
use App\Services\EventEnrollmentService;
use Illuminate\Http\RedirectResponse;

class EventEnrollmentAdminController extends Controller
{
    public function cancel(EventEnrollment $eventEnrollment): RedirectResponse
    {
        $event = $eventEnrollment->batch->event;

        if (! in_array($eventEnrollment->status, ['confirmed', 'waitlisted'], true)) {
            return redirect()->back()->with('error', 'Pendaftaran sudah tidak aktif.');
        }

        $eventEnrollment->update(['status' => 'cancelled']);

        app(EventEnrollmentService::class)->promoteWaitlistForBatch($eventEnrollment->batch);

        return redirect()->back()->with('success', 'Pendaftaran peserta dibatalkan.');
    }
}
