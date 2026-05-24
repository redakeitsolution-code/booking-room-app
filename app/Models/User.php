<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'personal_number',
        'password',
        'role',
        'events_access',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function eventEnrollments()
    {
        return $this->hasMany(EventEnrollment::class);
    }

    public function effectiveEventsAccess(): string
    {
        if ($this->role === 'admin') {
            return 'manage';
        }

        return $this->events_access ?? 'participate';
    }

    public function canViewEvents(): bool
    {
        return in_array($this->effectiveEventsAccess(), ['view', 'participate', 'manage'], true);
    }

    public function canEnrollEvents(): bool
    {
        return in_array($this->effectiveEventsAccess(), ['participate', 'manage'], true);
    }

    public function canManageEvents(): bool
    {
        return $this->role === 'admin' || $this->effectiveEventsAccess() === 'manage';
    }
}
