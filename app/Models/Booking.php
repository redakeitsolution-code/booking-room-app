<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Booking extends Model
{
    protected $fillable = [
        'user_id',
        'booker_name',
        'department',
        'room_id',
        'participants_count',
        'title',
        'description',
        'date',
        'start_time',
        'end_time',
        'status',
        'participants',
        'participants_list',
        'purpose',
        'remarks',
    ];

    protected $casts = [
        'date' => 'date',
    ];

    /**
     * Get the user that owns the booking.
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the room for the booking.
     */
    public function room()
    {
        return $this->belongsTo(Room::class);
    }

    /**
     * Get the additional items for the booking.
     */
    public function additionalItems()
    {
        return $this->hasMany(AdditionalItem::class);
    }

    /**
     * Alias to support snake_case relation usage.
     */
    public function additional_items()
    {
        return $this->additionalItems();
    }
}
