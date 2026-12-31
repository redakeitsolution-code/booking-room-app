<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Satu lembar voucher Fisik di sebuah request = satu perjalanan, dengan tanggal, rute,
 * dan data penyelesaian sendiri. Kolom itu kosong di request lama; baca lewat
 * VoucherRequest::sheets(). Nomornya dari stok departemen (VoucherSerial). Disimpan sebagai teks, bukan FK, supaya riwayat
 * request yang di-Cancel tetap utuh walau nomornya kemudian dihapus Admin.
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
    ];

    protected function casts(): array
    {
        return [
            'usage_date' => 'date',
            'nominal' => 'integer',
        ];
    }

    public function request(): BelongsTo
    {
        return $this->belongsTo(VoucherRequest::class, 'voucher_request_id');
    }
}
