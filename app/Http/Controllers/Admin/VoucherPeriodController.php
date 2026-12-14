<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\VoucherPeriodRequest;
use App\Models\Department;
use App\Models\VoucherPeriod;
use App\Models\VoucherQuota;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Admin: buat periode voucher dan isi kuota tiap departemen ("generate voucher").
 */
class VoucherPeriodController extends Controller
{
    public function index(): Response
    {
        $periods = VoucherPeriod::query()
            ->with(['quotas' => fn ($q) => $q->withUsage()->with('department:id,code,name')])
            ->orderByDesc('start_date')
            ->get()
            ->map(function (VoucherPeriod $p) {
                $quotas = $p->quotas
                    ->sortBy(fn (VoucherQuota $q) => $q->department->code)
                    ->map(fn (VoucherQuota $q) => [
                        'department_id' => $q->department_id,
                        'code' => $q->department->code,
                        'name' => $q->department->name,
                        'quota' => $q->quota,
                        'used' => (int) $q->used_count,
                        'pending' => (int) $q->pending_count,
                        'on_progress' => (int) $q->on_progress_count,
                        'done' => (int) $q->done_count,
                        'remaining' => $q->remaining(),
                    ])
                    ->values();

                return [
                    'id' => $p->id,
                    'name' => $p->name,
                    'start_date' => $p->start_date->toDateString(),
                    'end_date' => $p->end_date->toDateString(),
                    'phase' => $p->phase(),
                    'total_quota' => $quotas->sum('quota'),
                    'total_used' => $quotas->sum('used'),
                    'has_requests' => $p->requests()->exists(),
                    'quotas' => $quotas,
                ];
            });

        return Inertia::render('Admin/Vouchers/Periods', [
            'periods' => $periods,
            'departments' => Department::orderBy('code')->get(['id', 'code', 'name', 'is_active']),
        ]);
    }

    public function store(VoucherPeriodRequest $request): RedirectResponse
    {
        DB::transaction(function () use ($request) {
            $period = VoucherPeriod::create([
                ...$request->safe()->only(['name', 'start_date', 'end_date']),
                'created_by' => $request->user()->id,
            ]);

            foreach ($request->validated('quotas') as $row) {
                if ((int) $row['quota'] > 0) {
                    $period->quotas()->create([
                        'department_id' => $row['department_id'],
                        'quota' => (int) $row['quota'],
                    ]);
                }
            }
        });

        return redirect()->route('admin.voucher-periods.index')->with('success', 'Periode voucher dibuat dan kuota sudah dibagikan ke departemen.');
    }

    public function update(VoucherPeriodRequest $request, VoucherPeriod $voucherPeriod): RedirectResponse
    {
        DB::transaction(function () use ($request, $voucherPeriod) {
            $voucherPeriod->update($request->safe()->only(['name', 'start_date', 'end_date']));

            // Kunci kuota periode ini supaya tidak balapan dengan request yang sedang masuk.
            $existing = VoucherQuota::query()
                ->where('voucher_period_id', $voucherPeriod->id)
                ->lockForUpdate()
                ->get()
                ->keyBy('department_id');

            $errors = [];

            foreach ($request->validated('quotas') as $i => $row) {
                $newQuota = (int) $row['quota'];
                $quota = $existing->get((int) $row['department_id']);

                if (! $quota) {
                    if ($newQuota > 0) {
                        $voucherPeriod->quotas()->create(['department_id' => $row['department_id'], 'quota' => $newQuota]);
                    }

                    continue;
                }

                $used = $quota->usedRequests()->count();

                if ($newQuota < $used) {
                    $errors["quotas.{$i}.quota"] = "Tidak boleh kurang dari yang sudah terpakai ({$used}).";

                    continue;
                }

                if ($newQuota === 0 && ! $quota->requests()->exists()) {
                    $quota->delete();
                } else {
                    $quota->update(['quota' => $newQuota]);
                }
            }

            if ($errors !== []) {
                throw ValidationException::withMessages($errors);
            }
        });

        return redirect()->route('admin.voucher-periods.index')->with('success', 'Periode voucher diperbarui.');
    }

    public function destroy(VoucherPeriod $voucherPeriod): RedirectResponse
    {
        if ($voucherPeriod->requests()->exists()) {
            return back()->with('error', 'Periode ini sudah punya request voucher sehingga tidak dapat dihapus.');
        }

        $voucherPeriod->delete();

        return redirect()->route('admin.voucher-periods.index')->with('success', 'Periode voucher dihapus.');
    }
}
