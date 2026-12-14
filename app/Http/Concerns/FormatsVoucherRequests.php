<?php

namespace App\Http\Concerns;

use App\Models\VoucherRequest;
use Illuminate\Database\Eloquent\Builder;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Bentuk data request voucher untuk halaman (Inertia) dan export CSV.
 */
trait FormatsVoucherRequests
{
    /** Relasi yang dibutuhkan formatVoucherRequest(). */
    protected function voucherRequestRelations(): array
    {
        return [
            'user:id,name,email,personal_number',
            'quota.department:id,code,name',
            'quota.period:id,name',
            'validator:id,name',
            'completer:id,name',
            'canceller:id,name',
        ];
    }

    protected function formatVoucherRequest(VoucherRequest $r): array
    {
        $ownerId = (int) $r->user_id;

        return [
            'id' => $r->id,
            'status' => $r->status,
            'status_label' => VoucherRequest::STATUS_LABELS[$r->status] ?? $r->status,
            'period' => ['id' => $r->quota->period->id, 'name' => $r->quota->period->name],
            'department' => [
                'id' => $r->quota->department->id,
                'code' => $r->quota->department->code,
                'name' => $r->quota->department->name,
            ],
            'user' => [
                'id' => $r->user->id,
                'name' => $r->user->name,
                'personal_number' => $r->user->personal_number,
                'email' => $r->user->email,
            ],
            'date_from' => $r->date_from->toDateString(),
            'date_to' => $r->date_to->toDateString(),
            'location_from' => $r->location_from,
            'location_to' => $r->location_to,
            'created_at' => $r->created_at?->toIso8601String(),
            'validated_at' => $r->validated_at?->toIso8601String(),
            'validated_by_name' => $r->validator?->name,
            'nominal' => $r->nominal,
            'hull_number' => $r->hull_number,
            'driver_name' => $r->driver_name,
            'photo_url' => $r->photo_path ? route('user.vouchers.photo', $r) : null,
            'completed_at' => $r->completed_at?->toIso8601String(),
            'completed_by_name' => $r->completer?->name,
            'completed_by_owner' => $r->completed_by !== null && (int) $r->completed_by === $ownerId,
            'cancelled_at' => $r->cancelled_at?->toIso8601String(),
            'cancelled_by_name' => $r->canceller?->name,
            'cancelled_by_owner' => $r->cancelled_by !== null && (int) $r->cancelled_by === $ownerId,
            'cancel_reason' => $r->cancel_reason,
        ];
    }

    protected function exportVoucherRequestsCsv(Builder $query, string $filename): StreamedResponse
    {
        return response()->streamDownload(function () use ($query) {
            $handle = fopen('php://output', 'w');
            fprintf($handle, chr(0xEF).chr(0xBB).chr(0xBF));
            fputcsv($handle, [
                'ID', 'Periode', 'Kode Departemen', 'Departemen', 'Nama Pemohon', 'Personal Number',
                'Tanggal Pengajuan', 'Date From', 'Date To', 'Location From', 'Location To', 'Status',
                'Divalidasi Oleh', 'Tanggal Validasi', 'Nominal', 'Nomor Lambung', 'Nama Driver',
                'Diselesaikan Oleh', 'Tanggal Selesai', 'Dibatalkan Oleh', 'Alasan Cancel',
            ]);

            $query->with($this->voucherRequestRelations())->orderBy('id')->chunk(200, function ($requests) use ($handle) {
                foreach ($requests as $r) {
                    fputcsv($handle, [
                        $r->id,
                        $r->quota->period->name,
                        $r->quota->department->code,
                        $r->quota->department->name,
                        $r->user->name,
                        $r->user->personal_number ?? '',
                        $r->created_at?->format('Y-m-d H:i') ?? '',
                        $r->date_from->toDateString(),
                        $r->date_to->toDateString(),
                        $r->location_from,
                        $r->location_to,
                        VoucherRequest::STATUS_LABELS[$r->status] ?? $r->status,
                        $r->validator?->name ?? '',
                        $r->validated_at?->format('Y-m-d H:i') ?? '',
                        $r->nominal ?? '',
                        $r->hull_number ?? '',
                        $r->driver_name ?? '',
                        $r->completer?->name ?? '',
                        $r->completed_at?->format('Y-m-d H:i') ?? '',
                        $r->canceller?->name ?? '',
                        $r->cancel_reason ?? '',
                    ]);
                }
            });

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
