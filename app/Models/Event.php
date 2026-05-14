<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Event extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'description',
        'status',
    ];

    public function batches(): HasMany
    {
        return $this->hasMany(EventBatch::class);
    }

    public function scopePublished($query)
    {
        return $query->where('status', 'published');
    }
}
