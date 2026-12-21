<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * Pecahan voucher Elektrik (global), dikelola Admin.
 *
 * Request menyimpan nilai pecahan sebagai angka, jadi mengubah atau
 * menghapus pecahan tidak mengubah riwayat request.
 */
class VoucherDenomination extends Model
{
    protected $fillable = [
        'amount',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    /**
     * Nilai pecahan aktif, urut dari kecil.
     *
     * @return list<int>
     */
    public static function activeAmounts(): array
    {
        return static::query()->active()->orderBy('amount')->pluck('amount')->map(fn ($a) => (int) $a)->all();
    }
}
