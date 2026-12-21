<?php

namespace App\Services;

use App\Exceptions\VoucherException;
use App\Models\User;
use App\Models\VoucherDenomination;
use App\Models\VoucherPeriod;
use App\Models\VoucherQuota;
use App\Models\VoucherRequest;
use App\Models\VoucherSerial;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * Semua perubahan status request voucher lewat sini.
 *
 * Pola penguncian sama dengan EventEnrollmentService: baris kuota dikunci
 * (lockForUpdate) saat submit, sehingga dua request bersamaan tidak bisa
 * sama-sama mengambil voucher terakhir dan user tidak bisa dobel request.
 * Perubahan status lain mengunci baris request itu sendiri.
 *
 * Nomor seri ditentukan saat submit:
 * - Fisik: dipilih user dari stok departemen yang disediakan Admin di Periode &
 *   Kuota. Request yang di-Cancel mengembalikan nomornya ke stok.
 * - Elektrik: digenerate sistem; jatahnya dipotong dari budget sebesar pecahan.
 */
class VoucherRequestService
{
    /** Disk private: foto hanya bisa dibuka lewat route yang dicek policy. */
    public const PHOTO_DISK = 'local';

    /**
     * @param  array{type:string, department_id:int, denomination?:int|null, serial_number?:string|null, usage_date:string, location_from:string, location_to:string}  $data
     *
     * @throws VoucherException
     * @throws ValidationException dengan key `serial_number` bila nomor yang dipilih tidak tersedia
     */
    public function submit(User $user, array $data): VoucherRequest
    {
        // Dibaca di luar transaksi: di MySQL (REPEATABLE READ) pembacaan biasa sebelum lock
        // membuat hitungan sisa di bawah memakai data lama, sehingga lock jadi percuma.
        $period = VoucherPeriod::current();

        if (! $period) {
            throw new VoucherException('Belum ada periode voucher yang aktif. Silakan hubungi Admin.');
        }

        return DB::transaction(function () use ($user, $data, $period) {
            $type = $data['type'];
            $isElectric = $type === VoucherRequest::TYPE_ELECTRIC;
            $typeLabel = VoucherRequest::TYPE_LABELS[$type];

            $quota = VoucherQuota::query()
                ->where('voucher_period_id', $period->id)
                ->where('department_id', $data['department_id'])
                ->with('department')
                ->lockForUpdate()
                ->first();

            $allocation = $isElectric ? (int) $quota?->electric_budget : (int) $quota?->quota;

            if (! $quota || $allocation < 1) {
                throw new VoucherException("Departemen ini tidak mendapat jatah voucher {$typeLabel} di periode {$period->name}.");
            }

            if (! $quota->department->is_active) {
                throw new VoucherException('Departemen ini sudah tidak aktif.');
            }

            // Aturan 1x: per jenis, lalu per departemen, dalam satu periode.
            $alreadyRequested = $quota->usedRequests($type)->where('user_id', $user->id)->exists();

            if ($alreadyRequested) {
                throw new VoucherException("Anda sudah mengajukan voucher {$typeLabel} ke {$quota->department->code} pada periode {$period->name}. Tiap user hanya boleh 1x per jenis per departemen.");
            }

            $denomination = null;
            $serialNumber = null;

            if ($isElectric) {
                $denomination = (int) ($data['denomination'] ?? 0);

                if (! in_array($denomination, VoucherDenomination::activeAmounts(), true)) {
                    throw new VoucherException('Pecahan voucher elektrik tidak tersedia. Silakan pilih pecahan lain.');
                }

                $remaining = $quota->electricRemaining();

                if ($denomination > $remaining) {
                    throw new VoucherException("Sisa budget Elektrik {$quota->department->code} ({$this->rupiah($remaining)}) tidak cukup untuk pecahan {$this->rupiah($denomination)}.");
                }
            } else {
                if ($quota->remaining() < 1) {
                    throw new VoucherException("Kuota voucher Fisik {$quota->department->code} untuk periode {$period->name} sudah habis.");
                }

                $wanted = VoucherSerial::normalize($data['serial_number'] ?? null);
                $serialNumber = $quota->serials()->available()->where('serial_number', $wanted)->value('serial_number');

                if ($serialNumber === null) {
                    // Error di field supaya form tetap terbuka dan user tinggal memilih nomor lain.
                    throw ValidationException::withMessages([
                        'serial_number' => "Nomor seri {$wanted} sudah tidak tersedia di {$quota->department->code}. Silakan pilih nomor lain.",
                    ]);
                }
            }

            $request = VoucherRequest::create([
                'user_id' => $user->id,
                'voucher_quota_id' => $quota->id,
                'type' => $type,
                'denomination' => $denomination,
                'usage_date' => $data['usage_date'],
                'location_from' => $data['location_from'],
                'location_to' => $data['location_to'],
                'status' => VoucherRequest::STATUS_PENDING,
                'serial_number' => $serialNumber,
            ]);

            if ($isElectric) {
                $request->update(['serial_number' => $this->electricSerial($request)]);
            }

            return $request;
        });
    }

    /** Contoh: EV-202612-000042. Unik karena memakai ID request. */
    private function electricSerial(VoucherRequest $request): string
    {
        return sprintf('EV-%s-%06d', $request->created_at->format('Ym'), $request->id);
    }

    /**
     * Pending → On Progress, oleh Admin / Sub Admin departemen terkait.
     *
     * Nomor seri sudah ditentukan saat submit. `$serialNumber` hanya dipakai request
     * Fisik lama yang belum punya nomor; tanpa pilihan, dipakai nomor tersedia yang
     * pertama didaftarkan Admin.
     */
    public function approve(User $actor, VoucherRequest $request, ?string $serialNumber = null): VoucherRequest
    {
        return DB::transaction(function () use ($actor, $request, $serialNumber) {
            // Kunci jatahnya dulu (urutan sama dengan submit), supaya dua validasi
            // bersamaan di departemen yang sama tidak mengambil nomor yang sama.
            VoucherQuota::query()->whereKey($request->voucher_quota_id)->lockForUpdate()->first();
            $locked = $this->lock($request);

            if (! $locked->isPending()) {
                throw new VoucherException('Hanya request berstatus Pending yang bisa divalidasi.');
            }

            $locked->update([
                'status' => VoucherRequest::STATUS_ON_PROGRESS,
                'serial_number' => $locked->serial_number ?? ($locked->isElectric()
                    ? $this->electricSerial($locked)
                    : $this->pickSerial($locked, VoucherSerial::normalize($serialNumber))),
                'validated_by' => $actor->id,
                'validated_at' => now(),
            ]);

            return $locked;
        });
    }

    private function pickSerial(VoucherRequest $request, string $wanted): string
    {
        $serial = $request->quota->serials()
            ->available()
            ->when($wanted !== '', fn ($q) => $q->where('serial_number', $wanted))
            ->orderBy('id')
            ->value('serial_number');

        if ($serial !== null) {
            return $serial;
        }

        $code = $request->quota->department->code;

        throw new VoucherException($wanted !== ''
            ? "Nomor seri {$wanted} tidak tersedia untuk voucher Fisik {$code}. Pilih nomor lain."
            : "Belum ada nomor seri Fisik yang tersedia untuk {$code}. Admin perlu menambahkannya di Periode & Kuota.");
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
     * Elektrik: nominal otomatis sama dengan pecahan yang dipilih.
     *
     * @param  array{nominal?:int|null, hull_number:string, driver_name:string}  $data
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
                    'nominal' => $locked->isElectric() ? $locked->denomination : (int) $data['nominal'],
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

    private function rupiah(int $value): string
    {
        return 'Rp '.number_format($value, 0, ',', '.');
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
