<?php

namespace App\Policies;

use App\Models\User;
use App\Models\VoucherRequest;

/**
 * Akses per request voucher. Pemilik selalu boleh melihat dan menyelesaikan
 * request-nya; Admin semua departemen; Sub Admin hanya departemen yang dipegang.
 * Aturan status (Pending/On Progress) dicek di VoucherRequestService.
 */
class VoucherRequestPolicy
{
    public function view(User $user, VoucherRequest $request): bool
    {
        return $this->owns($user, $request) || $this->manages($user, $request);
    }

    /** Validasi dan cancel oleh Admin / Sub Admin. */
    public function manage(User $user, VoucherRequest $request): bool
    {
        return $this->manages($user, $request);
    }

    public function cancelOwn(User $user, VoucherRequest $request): bool
    {
        return $this->owns($user, $request);
    }

    /** Form penyelesaian: pemilik, atau Admin / Sub Admin (bypass). */
    public function complete(User $user, VoucherRequest $request): bool
    {
        return $this->owns($user, $request) || $this->manages($user, $request);
    }

    public function viewPhoto(User $user, VoucherRequest $request): bool
    {
        return $this->view($user, $request);
    }

    private function owns(User $user, VoucherRequest $request): bool
    {
        return (int) $request->user_id === (int) $user->id;
    }

    private function manages(User $user, VoucherRequest $request): bool
    {
        return $user->canManageVoucherDepartment($request->departmentId());
    }
}
