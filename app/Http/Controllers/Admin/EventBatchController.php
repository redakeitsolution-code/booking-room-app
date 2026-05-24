<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreEventBatchRequest;
use App\Http\Requests\Admin\UpdateEventBatchRequest;
use App\Models\Event;
use App\Models\EventBatch;
use Illuminate\Http\RedirectResponse;

class EventBatchController extends Controller
{
    public function store(StoreEventBatchRequest $request, Event $event): RedirectResponse
    {
        $data = $request->validated();
        unset($data['unlimited_capacity']);
        $data['start_time'] = $data['start_time'].':00';
        $data['end_time'] = $data['end_time'].':00';
        $data['allow_cross_batch_duplicate'] = $request->boolean('allow_cross_batch_duplicate');
        $data['allow_cross_event_enrollment'] = $request->boolean('allow_cross_event_enrollment');

        $event->batches()->create($data);

        return redirect()->route('admin.events.edit', $event)->with('success', 'Batch berhasil ditambahkan.');
    }

    public function update(UpdateEventBatchRequest $request, EventBatch $batch): RedirectResponse
    {
        $data = $request->validated();
        unset($data['unlimited_capacity']);
        $data['start_time'] = $data['start_time'].':00';
        $data['end_time'] = $data['end_time'].':00';
        $data['allow_cross_batch_duplicate'] = $request->boolean('allow_cross_batch_duplicate');
        $data['allow_cross_event_enrollment'] = $request->boolean('allow_cross_event_enrollment');

        $batch->update($data);

        return redirect()->route('admin.events.edit', $batch->event)->with('success', 'Batch diperbarui.');
    }

    public function destroy(EventBatch $batch): RedirectResponse
    {
        $event = $batch->event;
        $batch->delete();

        return redirect()->route('admin.events.edit', $event)->with('success', 'Batch dihapus.');
    }
}
