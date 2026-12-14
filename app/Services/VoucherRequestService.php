<?php

namespace App\Services;

use App\Exceptions\VoucherException;
use App\Models\User;
use App\Models\VoucherPeriod;
use App\Models\VoucherQuota;
use App\Models\VoucherRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Throwable;

/**
 * Semua perubahan status request voucher lewat sini.
 *
 * Pola penguncian sama dengan EventEnrollmentService: baris kuota dikunci
 * (lockForUpdate) saat submit, sehingga dua request bersamaan tidak bisa
 * sama-sama mengambil voucher terakhir dan user tidak bisa dobel request.
 * Perubahan status lain mengunci baris request itu sendiri.
 */
class VoucherRequestService
{
    /** Disk private: foto hanya bisa dibuka lewat route yang dicek policy. */
    public const PHOTO_DISK = 'local';

    /**
     * @param  array{department_id:int, date_from:string, date_to:string, location_from:string, location_to:string}  $data
     */
    public function submit(User $user, array $data): VoucherRequest
    {
        return DB::transaction(function () use ($user, $data) {
            $period = VoucherPeriod::current();

            if (! $period) {
                throw new VoucherException('Belum ada periode voucher yang aktif. Silakan hubungi Admin.');
            }

            $quota = VoucherQuota::query()
                ->where('voucher_period_id', $period->id)
                ->where('department_id', $data['department_id'])
                ->with('department')
                ->lockForUpdate()
                ->first();

            if (! $quota || $quota->quota < 1) {
                throw new VoucherException("Departemen ini tidak mendapat kuota voucher di periode {$period->name}.");
            }

            if (! $quota->department->is_active) {
                throw new VoucherException('Departemen ini sudah tidak aktif.');
            }

            $alreadyRequested = $quota->usedRequests()->where('user_id', $user->id)->exists();

            if ($alreadyRequested) {
                throw new VoucherException("Anda sudah mengajukan voucher ke {$quota->department->code} pada periode {$period->name}. Tiap user hanya boleh 1x per departemen.");
            }

            if ($quota->usedRequests()->count() >= $quota->quota) {
                throw new VoucherException("Kuota voucher {$quota->department->code} untuk periode {$period->name} sudah habis.");
            }

            return VoucherRequest::create([
                'user_id' => $user->id,
                'voucher_quota_id' => $quota->id,
                'date_from' => $data['date_from'],
                'date_to' => $data['date_to'],
                'location_from' => $data['location_from'],
                'location_to' => $data['location_to'],
                'status' => VoucherRequest::STATUS_PENDING,
            ]);
        });
    }

    /**
     * Pending → On Progress, oleh Admin / Sub Admin departemen terkait.
     */
    public function approve(User $actor, VoucherRequest $request): VoucherRequest
    {
        return DB::transaction(function () use ($actor, $request) {
            $locked = $this->lock($request);

            if (! $locked->isPending()) {
                throw new VoucherException('Hanya request berstatus Pending yang bisa divalidasi.');
            }

            $locked->update([
                'status' => VoucherRequest::STATUS_ON_PROGRESS,
                'validated_by' => $actor->id,
                'validated_at' => now(),
            ]);

            return $locked;
        });
    }

    /**
     * Pemilik request hanya bisa membatalkan selama masih Pending.
     */
    public function cancelByOwner(User $owner, VoucherRequest $request): VoucherRequest
    {
        return DB::transaction(function () use ($owner, $request) {
            $locked = $this->lock($request);

            if ((int) $locked->user_id !== (int) $owner->id) {
                throw new VoucherException('Anda hanya bisa membatalkan request milik sendiri.');
            }

            if (! $locked->isPending()) {
                throw new VoucherException('Request yang sudah divalidasi tidak bisa dibatalkan sendiri. Hubungi Admin/Sub Admin departemen.');
            }

            $this->markCancelled($locked, $owner, null);

            return $locked;
        });
    }

    /**
     * Admin / Sub Admin bisa membatalkan saat Pending atau On Progress, wajib alasan.
     */
    public function cancelByManager(User $actor, VoucherRequest $request, string $reason): VoucherRequest
    {
        return DB::transaction(function () use ($actor, $request, $reason) {
            $locked = $this->lock($request);

            if (! $locked->isPending() && ! $locked->isOnProgress()) {
                throw new VoucherException('Hanya request Pending atau On Progress yang bisa dibatalkan.');
            }

            $this->markCancelled($locked, $actor, $reason);

            return $locked;
        });
    }

    /**
     * On Progress → Done. Diisi pemilik, atau Admin / Sub Admin atas nama user.
     *
     * @param  array{nominal:int, hull_number:string, driver_name:string}  $data
     */
    public function complete(User $actor, VoucherRequest $request, array $data, UploadedFile $photo): VoucherRequest
    {
        $path = null;

        try {
            return DB::transaction(function () use ($actor, $request, $data, $photo, &$path) {
                $locked = $this->lock($request);

                if (! $locked->isOnProgress()) {
                    throw new VoucherException('Form penyelesaian hanya bisa diisi untuk request berstatus On Progress.');
                }

                $path = $photo->store('voucher-photos/'.now()->format('Y/m'), self::PHOTO_DISK);

                if (! $path) {
                    throw new VoucherException('Foto gagal disimpan. Silakan coba lagi.');
                }

                $locked->update([
                    'status' => VoucherRequest::STATUS_DONE,
                    'nominal' => $data['nominal'],
                    'hull_number' => $data['hull_number'],
                    'driver_name' => $data['driver_name'],
                    'photo_path' => $path,
                    'completed_by' => $actor->id,
                    'completed_at' => now(),
                ]);

                return $locked;
            });
        } catch (Throwable $e) {
            // Jangan tinggalkan file yatim bila penyimpanan data gagal.
            if ($path) {
                Storage::disk(self::PHOTO_DISK)->delete($path);
            }

            throw $e;
        }
    }

    private function lock(VoucherRequest $request): VoucherRequest
    {
        return VoucherRequest::query()->with('quota')->lockForUpdate()->findOrFail($request->id);
    }

    private function markCancelled(VoucherRequest $request, User $actor, ?string $reason): void
    {
        $request->update([
            'status' => VoucherRequest::STATUS_CANCELLED,
            'cancelled_by' => $actor->id,
            'cancelled_at' => now(),
            'cancel_reason' => $reason,
        ]);
    }
}
