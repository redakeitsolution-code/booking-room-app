<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Satu lembar voucher Fisik di sebuah request = satu perjalanan, dengan tanggal, rute,
 * dan data penyelesaian sendiri. Kolom itu kosong di request lama; baca lewat
 * VoucherRequest::sheets(). Nomornya dari stok departemen (VoucherSerial). Disimpan sebagai teks, bukan FK, supaya riwayat
 * request yang di-Cancel tetap utuh walau nomornya kemudian dihapus Admin.
 *
 * `cancelled_at` terisi bila hanya lembar ini yang dibatalkan. Bila seluruh request
 * dibatalkan, pembatalannya dicatat di request.
 */
class VoucherRequestSerial extends Model
{
    protected $fillable = [
        'voucher_request_id',
        'serial_number',
        'usage_date',
        'location_from',
        'location_to',
        'nominal',
        'hull_number',
        'driver_name',
        'photo_path',
        'cancelled_at',
        'cancelled_by',
        'cancel_reason',
    ];

    protected function casts(): array
    {
        return [
            'usage_date' => 'date',
            'nominal' => 'integer',
            'cancelled_at' => 'datetime',
        ];
    }

    public function request(): BelongsTo
    {
        return $this->belongsTo(VoucherRequest::class, 'voucher_request_id');
    }

    public function canceller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }
}
