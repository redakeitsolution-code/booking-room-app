<?php

namespace App\Contracts;

use App\Models\ApprovalRequest;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Relations\MorphOne;

/**
 * Pengajuan yang butuh approval (dipakai lewat trait HasApproval di model Eloquent).
 * Method `on...` dipanggil ApprovalService di dalam transaksinya; exception di sana
 * membatalkan seluruh perubahan.
 */
interface Approvable
{
    public function approvalRequest(): MorphOne;

    /** Salah satu ApprovalRequest::TYPES; menentukan prefix nomor dan urutan approval. */
    public function approvalType(): string;

    /** Setelah waktu ini pengajuan tidak bisa disetujui lagi. Null = tanpa batas. */
    public function approvalDeadline(): ?CarbonInterface;

    public function onApprovalSubmitted(): void;

    /** Semua tahap sudah disetujui. */
    public function onApproved(): void;

    public function onRejected(): void;

    public function onApprovalCancelled(): void;
}
