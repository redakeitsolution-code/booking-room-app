<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\EventBatch;
use App\Services\EventEnrollmentService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;

class EventEnrollmentController extends Controller
{
    public function enroll(EventBatch $batch, EventEnrollmentService $service): RedirectResponse
    {
        if ($batch->event->status !== 'published') {
            return redirect()->back()->with('error', 'Event tidak tersedia.');
        }

        $result = $service->enroll(Auth::user(), $batch);

        if (! $result['ok']) {
            return redirect()->back()->with('error', $result['message']);
        }

        return redirect()->back()->with('success', $result['message'] ?? 'Berhasil mendaftar.');
    }

    public function cancel(EventBatch $batch, EventEnrollmentService $service): RedirectResponse
    {
        $result = $service->cancel(Auth::user(), $batch);

        if (! $result['ok']) {
            return redirect()->back()->with('error', $result['message']);
        }

        return redirect()->back()->with('success', 'Pendaftaran dibatalkan.');
    }
}
