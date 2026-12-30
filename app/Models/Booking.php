<?php

namespace App\Models;

use App\Contracts\Approvable;
use App\Exceptions\ApprovalException;
use App\Models\Concerns\HasApproval;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Model;

class Booking extends Model implements Approvable
{
    use HasApproval;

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

    public function approvalType(): string
    {
        return ApprovalRequest::TYPE_INTERNAL;
    }

    public function approvalDeadline(): ?CarbonInterface
    {
        return $this->date->copy()->setTimeFromTimeString($this->start_time);
    }

    public function onApprovalSubmitted(): void
    {
        $this->update(['status' => 'pending']);
    }

    public function onApproved(): void
    {
        $this->update(['status' => 'confirmed']);
    }

    public function onRejected(): void
    {
        $this->update(['status' => 'rejected']);
    }

    public function onApprovalCancelled(): void
    {
        if ($this->status === 'completed') {
            throw new ApprovalException('Booking yang sudah selesai tidak dapat dibatalkan.');
        }

        $this->update(['status' => 'cancelled']);
    }
}
