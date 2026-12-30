<?php

namespace App\Services;

use App\Exceptions\VoucherException;
use App\Models\User;
use App\Models\VoucherPeriod;
use App\Models\VoucherQuota;
use App\Models\VoucherRequest;
use App\Models\VoucherRequestSerial;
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
 * Nomor voucher ditentukan saat submit:
 * - Fisik: user mengisi jumlah lembar; form mengambil nomor tersedia berikutnya dari
 *   stok departemen yang disediakan Admin di Periode & Kuota dan menampilkannya.
 *   Request yang di-Cancel mengembalikan nomornya ke stok.
 * - Elektrik: user mengisi nominal sendiri, yang dipotong dari budget departemen;
 *   Nomor Request-nya digenerate sistem.
 *
 * Tiap lembar Fisik adalah satu perjalanan: tanggal, rute, dan data penyelesaiannya
 * disimpan di lembar itu. Baris request menyimpan perjalanan pertama (dipakai filter
 * tanggal laporan) dan total nominal.
 *
 * User boleh mengajukan lagi ke jenis & departemen yang sama setelah request
 * sebelumnya Done atau di-Cancel; selama masih Pending / On Progress belum boleh.
 */
class VoucherRequestService
{
    /** Disk private: foto hanya bisa dibuka lewat route yang dicek policy. */
    public const PHOTO_DISK = 'local';

    /**
     * @param  array{type:string, department_id:int, amount?:int|null, serial_numbers?:list<string>|null, trips:list<array{usage_date:string, location_from:string, location_to:string}>}  $data  `trips` urut sesuai `serial_numbers`; Elektrik hanya satu
     *
     * @throws VoucherException
     * @throws ValidationException dengan key `serial_numbers` / `amount` bila pilihan user tidak bisa dipenuhi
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

            $code = $quota->department->code;

            if (! $quota->department->is_active) {
                throw new VoucherException('Departemen ini sudah tidak aktif.');
            }

            $hasActive = $quota->requests()
                ->where('type', $type)
                ->where('user_id', $user->id)
                ->whereIn('status', VoucherRequest::ACTIVE_STATUSES)
                ->exists();

            if ($hasActive) {
                throw new VoucherException("Anda masih punya request voucher {$typeLabel} ke {$code} yang belum selesai. Request lagi setelah request itu Done atau dibatalkan.");
            }

            $serials = $isElectric ? [] : $this->pickRequestedSerials($quota, $data['serial_numbers'] ?? []);
            $amount = $isElectric ? $this->checkAmount($quota, (int) ($data['amount'] ?? 0)) : null;

            $request = VoucherRequest::create([
                'user_id' => $user->id,
                'voucher_quota_id' => $quota->id,
                'type' => $type,
                'quantity' => $isElectric ? 1 : count($serials),
                'amount' => $amount,
                ...$this->trip($data['trips'][0]),
                'status' => VoucherRequest::STATUS_PENDING,
            ]);

            if ($isElectric) {
                $request->update(['serial_number' => $this->electricSerial($request)]);
            } else {
                $request->serials()->createMany(array_map(
                    fn (string $number, array $trip) => ['serial_number' => $number, ...$this->trip($trip)],
                    $serials,
                    $data['trips'],
                ));
            }

            return $request->load('serials');
        });
    }

    /**
     * @param  array<string, mixed>  $trip
     * @return array{usage_date:string, location_from:string, location_to:string}
     */
    private function trip(array $trip): array
    {
        return [
            'usage_date' => $trip['usage_date'],
            'location_from' => $trip['location_from'],
            'location_to' => $trip['location_to'],
        ];
    }

    /**
     * Nomor seri yang tampil di form user, setelah dicek masih tersedia di departemen ini dan
     * tidak melebihi sisa kuota. Error dipasang di field supaya form tetap terbuka.
     *
     * @param  list<string>  $wanted
     * @return list<string>
     */
    private function pickRequestedSerials(VoucherQuota $quota, array $wanted): array
    {
        $code = $quota->department->code;
        $remaining = $quota->remaining();

        if ($remaining < 1) {
            throw new VoucherException("Kuota voucher Fisik {$code} untuk periode {$quota->period->name} sudah habis.");
        }

        $wanted = collect($wanted)->map(fn ($n) => VoucherSerial::normalize($n))->filter()->unique()->values();

        if ($wanted->count() > $remaining) {
            throw ValidationException::withMessages([
                'serial_numbers' => "Sisa kuota Fisik {$code} tinggal {$remaining} lembar. Kurangi jumlah lembarnya.",
            ]);
        }

        $available = $quota->serials()->available()->whereIn('serial_number', $wanted->all())->pluck('serial_number');
        $taken = $wanted->diff($available);

        if ($taken->isNotEmpty()) {
            throw ValidationException::withMessages([
                'serial_numbers' => "Nomor seri {$taken->join(', ')} sudah tidak tersedia di {$code}. Nomor seri sudah diperbarui, silakan ajukan lagi.",
            ]);
        }

        return $wanted->all();
    }

    private function checkAmount(VoucherQuota $quota, int $amount): int
    {
        $remaining = $quota->electricRemaining();

        if ($amount > $remaining) {
            throw ValidationException::withMessages([
                'amount' => "Nominal {$this->rupiah($amount)} melebihi sisa budget Elektrik {$quota->department->code} ({$this->rupiah($remaining)}).",
            ]);
        }

        return $amount;
    }

    /** Contoh: EV-202612-000042. Unik karena memakai ID request. */
    private function electricSerial(VoucherRequest $request): string
    {
        return sprintf('EV-%s-%06d', $request->created_at->format('Ym'), $request->id);
    }

    /**
     * Pending → On Progress, oleh Admin / Sub Admin departemen terkait.
     *
     * Nomor voucher sudah ditentukan saat submit. `$serialNumber` hanya dipakai request
     * Fisik lama (1 lembar) yang belum punya nomor; tanpa pilihan, dipakai nomor tersedia
     * yang pertama didaftarkan Admin.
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

            if ($locked->isPhysical() && $locked->serials->isEmpty()) {
                $locked->serials()->create(['serial_number' => $this->pickSerial($locked, VoucherSerial::normalize($serialNumber))]);
            }

            $locked->update([
                'status' => VoucherRequest::STATUS_ON_PROGRESS,
                'serial_number' => $locked->isElectric() ? ($locked->serial_number ?? $this->electricSerial($locked)) : null,
                'validated_by' => $actor->id,
                'validated_at' => now(),
            ]);

            return $locked->load('serials');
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
     *
     * @param  list<int>|null  $serialIds  lembar Fisik yang dibatalkan; null = seluruh request
     */
    public function cancelByOwner(User $owner, VoucherRequest $request, ?array $serialIds = null): VoucherRequest
    {
        return DB::transaction(function () use ($owner, $request, $serialIds) {
            $locked = $this->lock($request);

            if ((int) $locked->user_id !== (int) $owner->id) {
                throw new VoucherException('Anda hanya bisa membatalkan request milik sendiri.');
            }

            if (! $locked->isPending()) {
                throw new VoucherException('Request yang sudah divalidasi tidak bisa dibatalkan sendiri. Hubungi Admin/Sub Admin departemen.');
            }

            $this->markCancelled($locked, $owner, null, $serialIds);

            return $locked;
        });
    }

    /**
     * Admin / Sub Admin bisa membatalkan saat Pending atau On Progress, wajib alasan.
     *
     * @param  list<int>|null  $serialIds  lembar Fisik yang dibatalkan; null = seluruh request
     */
    public function cancelByManager(User $actor, VoucherRequest $request, string $reason, ?array $serialIds = null): VoucherRequest
    {
        return DB::transaction(function () use ($actor, $request, $reason, $serialIds) {
            $locked = $this->lock($request);

            if (! $locked->isPending() && ! $locked->isOnProgress()) {
                throw new VoucherException('Hanya request Pending atau On Progress yang bisa dibatalkan.');
            }

            $this->markCancelled($locked, $actor, $reason, $serialIds);

            return $locked;
        });
    }

    /**
     * On Progress → Done. Diisi pemilik, atau Admin / Sub Admin atas nama user.
     * Fisik: satu isian per lembar, nominal request = jumlah semua lembar.
     * Elektrik: satu isian, nominal otomatis sama dengan yang diajukan.
     *
     * @param  list<array{nominal?:int|string|null, hull_number:string, driver_name:string, photo:UploadedFile}>  $sheets  urut sesuai VoucherRequest::sheets()
     */
    public function complete(User $actor, VoucherRequest $request, array $sheets): VoucherRequest
    {
        $paths = [];

        try {
            return DB::transaction(function () use ($actor, $request, $sheets, &$paths) {
                $locked = $this->lock($request);

                if (! $locked->isOnProgress()) {
                    throw new VoucherException('Form penyelesaian hanya bisa diisi untuk request berstatus On Progress.');
                }

                if (count($sheets) !== $locked->sheetCount()) {
                    throw new VoucherException('Form penyelesaian harus diisi untuk semua lembar.');
                }

                $completions = [];

                foreach ($sheets as $sheet) {
                    $path = $sheet['photo']->store('voucher-photos/'.now()->format('Y/m'), self::PHOTO_DISK);

                    if (! $path) {
                        throw new VoucherException('Foto gagal disimpan. Silakan coba lagi.');
                    }

                    $paths[] = $path;
                    $completions[] = [
                        'nominal' => $locked->isElectric() ? $locked->amount : (int) $sheet['nominal'],
                        'hull_number' => $sheet['hull_number'],
                        'driver_name' => $sheet['driver_name'],
                        'photo_path' => $path,
                    ];
                }

                if ($locked->isElectric() || $locked->serials->isEmpty()) {
                    $locked->fill($completions[0]);
                } else {
                    $locked->serials->each(fn (VoucherRequestSerial $serial, int $i) => $serial->update($completions[$i]));
                    $locked->fill(['nominal' => array_sum(array_column($completions, 'nominal'))]);
                }

                $locked->update([
                    'status' => VoucherRequest::STATUS_DONE,
                    'completed_by' => $actor->id,
                    'completed_at' => now(),
                ]);

                return $locked;
            });
        } catch (Throwable $e) {
            // Jangan tinggalkan file yatim bila penyimpanan data gagal.
            Storage::disk(self::PHOTO_DISK)->delete($paths);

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

    /**
     * @param  list<int>|null  $serialIds
     */
    private function markCancelled(VoucherRequest $request, User $actor, ?string $reason, ?array $serialIds = null): void
    {
        $cancellation = [
            'cancelled_by' => $actor->id,
            'cancelled_at' => now(),
            'cancel_reason' => $reason,
        ];

        if ($serialIds !== null) {
            $chosen = $request->serials->whereIn('id', $serialIds);

            if ($chosen->isEmpty() || $chosen->count() !== count($serialIds)) {
                throw new VoucherException('Lembar yang dipilih tidak ada di request ini atau sudah dibatalkan. Muat ulang halaman, lalu pilih lagi.');
            }

            if ($chosen->count() < $request->serials->count()) {
                $chosen->each(fn (VoucherRequestSerial $serial) => $serial->update($cancellation));
                $this->keepRemainingSheets($request);

                return;
            }
        }

        $request->update(['status' => VoucherRequest::STATUS_CANCELLED, ...$cancellation]);
    }

    /** Jumlah lembar dan perjalanan pertama di request mengikuti lembar yang masih berlaku. */
    private function keepRemainingSheets(VoucherRequest $request): void
    {
        $request->load(['serials', 'cancelledSerials']);
        $first = $request->serials->first();

        $request->update([
            'quantity' => $request->serials->count(),
            // Lembar request lama tidak punya tanggal & rute sendiri; semuanya memakai milik request.
            ...($first->usage_date ? $first->only(['usage_date', 'location_from', 'location_to']) : []),
        ]);
    }
}
