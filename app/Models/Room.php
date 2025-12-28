<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Room extends Model
{
    protected $fillable = [
        'name',
        'capacity',
        'facilities',
        'status',
        'image',
        'description',
    ];

    protected $casts = [
        'capacity' => 'integer',
    ];

    /**
     * Get the bookings for the room.
     * TODO: Uncomment when Booking model is implemented
     */
    // public function bookings()
    // {
    //     return $this->hasMany(\App\Models\Booking::class);
    // }
}
