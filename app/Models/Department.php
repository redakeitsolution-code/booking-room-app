<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Department extends Model
{
    protected $fillable = [
        'code',
        'name',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    /**
     * Booking menyimpan kode departemen sebagai string di `bookings.department`.
     */
    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'department', 'code');
    }

    /**
     * Sub Admin yang memegang departemen ini.
     */
    public function managers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'department_user')->withTimestamps();
    }

    public function voucherQuotas(): HasMany
    {
        return $this->hasMany(VoucherQuota::class);
    }

    public function approvalRequests(): HasMany
    {
        return $this->hasMany(ApprovalRequest::class);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    /**
     * Kode tidak boleh diganti bila sudah tersimpan di data booking,
     * karena booking lama mereferensikan departemen lewat kodenya.
     */
    public function hasBookings(): bool
    {
        return $this->bookings()->exists();
    }

    /**
     * Departemen yang sudah dipakai (booking, pengajuan approval, kuota voucher,
     * atau dipegang Sub Admin) tidak boleh dihapus, cukup dinonaktifkan.
     */
    public function isInUse(): bool
    {
        return $this->hasBookings()
            || $this->approvalRequests()->exists()
            || $this->voucherQuotas()->exists()
            || $this->managers()->exists();
    }
}
