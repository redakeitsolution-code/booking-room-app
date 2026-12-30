<?php

namespace App\Services;

use App\Contracts\Approvable;
use App\Exceptions\ApprovalException;
use App\Models\ApprovalLog;
use App\Models\ApprovalRequest;
use App\Models\ApprovalStep;
use App\Models\Department;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Alur approval Booking Internal, Booking Eksternal, dan Lembur.
 *
 * Urutan tahap ada di ApprovalRequest::FLOWS dan semua tahap wajib disetujui. Satu
 * penolakan mengakhiri pengajuan. Tiap tindakan dicatat di approval_logs.
 */
class ApprovalService
{
    public function __construct(private readonly RequestNumberService $numbers) {}

    /**
     * Panggil di transaksi yang sama dengan pembuatan pengajuannya.
     *
     * @throws ApprovalException
     */
    public function submit(Approvable $approvable, User $requester, Department $department, User $head): ApprovalRequest
    {
        if ($head->is($requester)) {
            throw new ApprovalException('Anda tidak bisa memilih diri sendiri sebagai Head Department.');
        }

        // Head tidak boleh mengambil tahap Admin; tanpa Admin lain pengajuan akan macet.
        if (! User::where('role', 'admin')->whereKeyNot($head->id)->exists()) {
            throw new ApprovalException('Belum ada Admin lain yang bisa menyetujui pengajuan ini. Pilih Head Department lain.');
        }

        return DB::transaction(function () use ($approvable, $requester, $department, $head) {
            $type = $approvable->approvalType();

            $request = $approvable->approvalRequest()->create([
                'request_number' => $this->numbers->next($type, $department),
                'type' => $type,
                'requester_id' => $requester->id,
                'department_id' => $department->id,
                'head_user_id' => $head->id,
                'status' => ApprovalRequest::STATUS_PENDING,
            ]);

            foreach (ApprovalRequest::FLOWS[$type] as $index => $role) {
                $request->steps()->create([
                    'step_order' => $index + 1,
                    'role' => $role,
                    'status' => ApprovalStep::STATUS_PENDING,
                ]);
            }

            $this->log($request, ApprovalLog::ACTION_SUBMITTED, $requester);
            $approvable->onApprovalSubmitted();

            return $request->load('steps');
        });
    }

    /**
     * @throws ApprovalException
     */
    public function approve(User $actor, ApprovalRequest $request, ?string $note = null): ApprovalRequest
    {
        return DB::transaction(function () use ($actor, $request, $note) {
            $locked = $this->lock($request);
            $step = $this->decidableStep($actor, $locked);

            if ($locked->approvable->approvalDeadline()?->isPast()) {
                throw new ApprovalException('Jadwal pengajuan ini sudah lewat, jadi tidak bisa disetujui lagi.');
            }

            $this->decide($step, $actor, ApprovalStep::STATUS_APPROVED, $note);
            $this->log($locked, ApprovalLog::ACTION_APPROVED, $actor, $step->role, $note);

            if ($locked->currentStep() === null) {
                $this->finish($locked, ApprovalRequest::STATUS_APPROVED);
                $locked->approvable->onApproved();
            }

            return $locked;
        });
    }

    /**
     * @throws ApprovalException
     */
    public function reject(User $actor, ApprovalRequest $request, string $reason): ApprovalRequest
    {
        $reason = $this->requireReason($reason, 'Alasan penolakan wajib diisi.');

        return DB::transaction(function () use ($actor, $request, $reason) {
            $locked = $this->lock($request);
            $step = $this->decidableStep($actor, $locked);

            $this->decide($step, $actor, ApprovalStep::STATUS_REJECTED, $reason);
            $this->log($locked, ApprovalLog::ACTION_REJECTED, $actor, $step->role, $reason);
            $this->finish($locked, ApprovalRequest::STATUS_REJECTED);
            $locked->approvable->onRejected();

            return $locked;
        });
    }

    /**
     * Oleh pengaju, atau Admin dengan alasan. Pengajuan yang sudah disetujui masih bisa
     * dibatalkan, kecuali ditolak oleh approvable (misalnya booking sudah selesai).
     *
     * @throws ApprovalException
     */
    public function cancel(User $actor, ApprovalRequest $request, ?string $reason = null): ApprovalRequest
    {
        return DB::transaction(function () use ($actor, $request, $reason) {
            $locked = $this->lock($request);
            $isRequester = (int) $locked->requester_id === (int) $actor->id;

            if (! $isRequester && ! $actor->isAdmin()) {
                throw new ApprovalException('Anda tidak memiliki izin untuk membatalkan pengajuan ini.');
            }

            if (! in_array($locked->status, [ApprovalRequest::STATUS_PENDING, ApprovalRequest::STATUS_APPROVED], true)) {
                throw new ApprovalException('Pengajuan yang sudah ditolak atau dibatalkan tidak bisa dibatalkan lagi.');
            }

            if (! $isRequester) {
                $reason = $this->requireReason($reason, 'Alasan pembatalan wajib diisi.');
            }

            $this->log($locked, ApprovalLog::ACTION_CANCELLED, $actor, $isRequester ? null : ApprovalStep::ROLE_ADMIN, $reason);
            $this->finish($locked, ApprovalRequest::STATUS_CANCELLED);
            $locked->approvable->onApprovalCancelled();

            return $locked;
        });
    }

    private function lock(ApprovalRequest $request): ApprovalRequest
    {
        return ApprovalRequest::query()->with(['steps', 'approvable'])->lockForUpdate()->findOrFail($request->id);
    }

    private function decidableStep(User $actor, ApprovalRequest $request): ApprovalStep
    {
        $step = $request->currentStep();

        if (! $step) {
            throw new ApprovalException('Pengajuan ini sudah tidak menunggu persetujuan.');
        }

        if (! $request->canBeDecidedBy($actor)) {
            throw new ApprovalException('Pengajuan ini sedang menunggu keputusan '.ApprovalStep::ROLE_LABELS[$step->role].' dan tidak bisa Anda proses.');
        }

        return $step;
    }

    private function decide(ApprovalStep $step, User $actor, string $status, ?string $note): void
    {
        $step->update([
            'status' => $status,
            'decided_by' => $actor->id,
            'decided_at' => now(),
            'note' => $note,
        ]);
    }

    private function finish(ApprovalRequest $request, string $status): void
    {
        $request->update(['status' => $status, 'finished_at' => now()]);
    }

    private function requireReason(?string $reason, string $message): string
    {
        $reason = trim((string) $reason);

        return $reason !== '' ? $reason : throw new ApprovalException($message);
    }

    private function log(ApprovalRequest $request, string $action, User $actor, ?string $role = null, ?string $note = null): void
    {
        $request->logs()->create([
            'action' => $action,
            'role' => $role,
            'actor_id' => $actor->id,
            'actor_name' => $actor->name,
            'note' => $note,
        ]);
    }
}
