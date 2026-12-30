<?php

namespace App\Policies;

use App\Models\ApprovalRequest;
use App\Models\User;

class ApprovalRequestPolicy
{
    /** Pengaju, Head yang dipilih, dan Admin. */
    public function view(User $user, ApprovalRequest $request): bool
    {
        return $user->isAdmin()
            || in_array((int) $user->id, [(int) $request->requester_id, (int) $request->head_user_id], true);
    }

    /** Menyetujui atau menolak tahap yang sedang berjalan. */
    public function decide(User $user, ApprovalRequest $request): bool
    {
        return $request->canBeDecidedBy($user);
    }
}
