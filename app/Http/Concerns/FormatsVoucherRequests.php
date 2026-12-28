<?php

namespace App\Http\Concerns;

use App\Models\VoucherRequest;

/**
 * Bentuk data request voucher untuk halaman (Inertia).
 */
trait FormatsVoucherRequests
{
    /** Relasi yang dibutuhkan formatVoucherRequest(). */
    protected function voucherRequestRelations(): array
    {
        return [
            'user:id,name,email,personal_number',
            'serials:id,voucher_request_id,serial_number',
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
            'type' => $r->type,
            'type_label' => $r->typeLabel(),
            'quantity' => $r->quantity,
            'amount' => $r->amount,
            'serial_numbers' => $r->isPhysical() ? $r->voucherNumbers() : [],
            'request_number' => $r->isElectric() ? $r->serial_number : null,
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
            'usage_date' => $r->usage_date->toDateString(),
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
}
