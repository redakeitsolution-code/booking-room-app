<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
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
     * Cache per instance untuk managedDepartmentIds() (bukan kolom database).
     *
     * @var list<int>|null
     */
    protected ?array $managedDepartmentIdsCache = null;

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

    /**
     * Departemen yang dipegang user ini sebagai Sub Admin.
     */
    public function managedDepartments(): BelongsToMany
    {
        return $this->belongsToMany(Department::class, 'department_user')->withTimestamps();
    }

    public function voucherRequests(): HasMany
    {
        return $this->hasMany(VoucherRequest::class);
    }

    /**
     * Pernah mengajukan, dipilih sebagai Head, atau memproses pengajuan.
     * User seperti ini tidak boleh dihapus karena menjadi bagian audit trail.
     */
    public function hasApprovalHistory(): bool
    {
        return ApprovalRequest::where('requester_id', $this->id)->orWhere('head_user_id', $this->id)->exists()
            || ApprovalLog::where('actor_id', $this->id)->exists();
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function isSubAdmin(): bool
    {
        return $this->role === 'sub_admin';
    }

    /**
     * ID departemen yang dipegang Sub Admin. Kosong untuk role lain
     * (Admin memegang semua departemen, lihat canManageVoucherDepartment()).
     *
     * @return list<int>
     */
    public function managedDepartmentIds(): array
    {
        if (! $this->isSubAdmin()) {
            return [];
        }

        return $this->managedDepartmentIdsCache ??= $this->managedDepartments()
            ->pluck('departments.id')
            ->map(fn ($id) => (int) $id)
            ->all();
    }

    /**
     * Boleh membuka menu kelola voucher (daftar request, report).
     */
    public function canManageVouchers(): bool
    {
        return $this->isAdmin() || ($this->isSubAdmin() && $this->managedDepartmentIds() !== []);
    }

    /**
     * Boleh memvalidasi, membatalkan, dan mengisi form penyelesaian
     * request voucher di departemen ini.
     */
    public function canManageVoucherDepartment(int $departmentId): bool
    {
        if ($this->isAdmin()) {
            return true;
        }

        return in_array($departmentId, $this->managedDepartmentIds(), true);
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
