<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AdditionalItem extends Model
{
    protected $fillable = [
        'booking_id',
        'item_name',
        'quantity',
        'notes',
        'is_prepared',
    ];

    protected $casts = [
        'quantity' => 'integer',
        'is_prepared' => 'boolean',
    ];

    /**
     * Get the booking that owns the additional item.
     */
    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }
}
