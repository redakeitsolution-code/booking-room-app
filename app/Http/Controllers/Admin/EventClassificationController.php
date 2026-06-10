<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreEventClassificationRequest;
use App\Http\Requests\Admin\UpdateEventClassificationRequest;
use App\Models\EventClassification;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class EventClassificationController extends Controller
{
    public function index(): Response
    {
        $classifications = EventClassification::query()
            ->withCount('events')
            ->orderBy('name')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (EventClassification $c) => [
                'id' => $c->id,
                'name' => $c->name,
                'description' => $c->description,
                'is_active' => $c->is_active,
                'events_count' => $c->events_count,
            ]);

        return Inertia::render('Admin/EventClassifications/Index', [
            'classifications' => $classifications,
        ]);
    }

    public function store(StoreEventClassificationRequest $request): RedirectResponse
    {
        EventClassification::create([
            ...$request->validated(),
            'is_active' => $request->boolean('is_active', true),
        ]);

        return redirect()->route('admin.event-classifications.index')->with('success', 'Klasifikasi berhasil ditambahkan.');
    }

    public function update(UpdateEventClassificationRequest $request, EventClassification $eventClassification): RedirectResponse
    {
        $eventClassification->update([
            ...$request->validated(),
            'is_active' => $request->boolean('is_active', $eventClassification->is_active),
        ]);

        return redirect()->route('admin.event-classifications.index')->with('success', 'Klasifikasi diperbarui.');
    }

    public function destroy(EventClassification $eventClassification): RedirectResponse
    {
        if ($eventClassification->events()->exists()) {
            return redirect()->back()->with('error', 'Klasifikasi masih digunakan oleh event.');
        }

        $eventClassification->delete();

        return redirect()->route('admin.event-classifications.index')->with('success', 'Klasifikasi dihapus.');
    }
}
