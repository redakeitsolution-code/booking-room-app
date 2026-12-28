<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Satu lembar voucher Fisik di sebuah request. Nomornya dipilih user dari stok
 * departemen (VoucherSerial). Disimpan sebagai teks, bukan FK, supaya riwayat
 * request yang di-Cancel tetap utuh walau nomornya kemudian dihapus Admin.
 */
class VoucherRequestSerial extends Model
{
    protected $fillable = [
        'voucher_request_id',
        'serial_number',
    ];

    public function request(): BelongsTo
    {
        return $this->belongsTo(VoucherRequest::class, 'voucher_request_id');
    }
}
