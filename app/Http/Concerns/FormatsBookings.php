<?php

namespace App\Http\Concerns;

use App\Models\Booking;

trait FormatsBookings
{
    protected function formatBookingForDisplay(Booking $booking): Booking
    {
        $booking->date = $booking->date->format('Y-m-d');
        $booking->start_time = date('H:i', strtotime($booking->start_time));
        $booking->end_time = date('H:i', strtotime($booking->end_time));

        return $booking;
    }

    protected function paginatedBookingsQuery(\Illuminate\Database\Eloquent\Builder $query, \Illuminate\Http\Request $request): \Illuminate\Contracts\Pagination\LengthAwarePaginator
    {
        $status = $request->query('status', 'all');
        $search = $request->query('search', '');

        return $query
            ->when($status !== 'all' && $status !== '', fn ($q) => $q->where('status', $status))
            ->when($search !== '', function ($q) use ($search) {
                $term = '%'.$search.'%';
                $q->where(function ($inner) use ($term) {
                    $inner->where('title', 'like', $term)
                        ->orWhereHas('room', fn ($r) => $r->where('name', 'like', $term))
                        ->orWhereHas('user', fn ($u) => $u->where('name', 'like', $term));
                });
            })
            ->orderBy('date', 'desc')
            ->orderBy('start_time', 'desc')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Booking $booking) => $this->formatBookingForDisplay($booking));
    }

    protected function filteredBookingsQuery(\Illuminate\Database\Eloquent\Builder $query, \Illuminate\Http\Request $request): \Illuminate\Database\Eloquent\Builder
    {
        $status = $request->query('status', 'all');
        $startDate = $request->query('start_date', '');
        $endDate = $request->query('end_date', '');
        $roomId = $request->query('room_id', 'all');

        return $query
            ->when($startDate !== '', fn ($q) => $q->whereDate('date', '>=', $startDate))
            ->when($endDate !== '', fn ($q) => $q->whereDate('date', '<=', $endDate))
            ->when($status !== 'all' && $status !== '', fn ($q) => $q->where('status', $status))
            ->when($roomId !== 'all' && $roomId !== '' && $roomId !== null, fn ($q) => $q->where('room_id', $roomId))
            ->orderBy('date', 'desc')
            ->orderBy('start_time', 'desc');
    }

    protected function bookingStatusLabel(string $status): string
    {
        return match ($status) {
            'confirmed' => 'Dikonfirmasi',
            'pending' => 'Menunggu',
            'cancelled' => 'Dibatalkan',
            default => 'Selesai',
        };
    }

    protected function exportBookingsCsv(\Illuminate\Database\Eloquent\Builder $query, string $filename): \Symfony\Component\HttpFoundation\StreamedResponse
    {
        return response()->streamDownload(function () use ($query) {
            $handle = fopen('php://output', 'w');
            fprintf($handle, chr(0xEF).chr(0xBB).chr(0xBF));
            fputcsv($handle, [
                'Tanggal', 'Waktu Mulai', 'Waktu Selesai', 'Ruangan', 'User', 'Email',
                'Judul', 'Pemesan', 'Departemen', 'Deskripsi', 'Tujuan', 'Jumlah Peserta',
                'Daftar Peserta', 'Item Tambahan', 'Catatan', 'Status',
            ]);

            $query->with(['room', 'user', 'additionalItems'])->chunk(200, function ($bookings) use ($handle) {
                foreach ($bookings as $booking) {
                    $booking = $this->formatBookingForDisplay($booking);
                    $items = $booking->additionalItems
                        ?->map(fn ($item) => $item->item_name.' ('.$item->quantity.'x)'.($item->notes ? ' - '.$item->notes : ''))
                        ->join(' | ') ?? '';

                    fputcsv($handle, [
                        $booking->date,
                        $booking->start_time,
                        $booking->end_time,
                        $booking->room?->name ?? '',
                        $booking->user?->name ?? '',
                        $booking->user?->email ?? '',
                        $booking->title,
                        $booking->booker_name ?? '',
                        $booking->department ?? '',
                        $booking->description ?? '',
                        $booking->purpose ?? '',
                        $booking->participants_count ?? '',
                        str_replace("\n", ' | ', $booking->participants_list ?? ''),
                        $items,
                        $booking->remarks ?? '',
                        $this->bookingStatusLabel($booking->status),
                    ]);
                }
            });

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
