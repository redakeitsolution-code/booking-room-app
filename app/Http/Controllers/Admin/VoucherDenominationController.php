<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\VoucherDenominationRequest;
use App\Models\VoucherDenomination;
use App\Models\VoucherRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Admin: config pecahan voucher Elektrik (global untuk semua periode & departemen).
 */
class VoucherDenominationController extends Controller
{
    public function index(): Response
    {
        $usage = VoucherRequest::query()
            ->where('type', VoucherRequest::TYPE_ELECTRIC)
            ->select('denomination', DB::raw('COUNT(*) as total'))
            ->groupBy('denomination')
            ->pluck('total', 'denomination');

        return Inertia::render('Admin/Vouchers/Denominations', [
            'denominations' => VoucherDenomination::query()
                ->orderBy('amount')
                ->get()
                ->map(fn (VoucherDenomination $d) => [
                    'id' => $d->id,
                    'amount' => $d->amount,
                    'is_active' => $d->is_active,
                    'times_used' => (int) ($usage[$d->amount] ?? 0),
                ]),
        ]);
    }

    public function store(VoucherDenominationRequest $request): RedirectResponse
    {
        VoucherDenomination::create($request->validated());

        return back()->with('success', 'Pecahan voucher elektrik ditambahkan.');
    }

    public function update(VoucherDenominationRequest $request, VoucherDenomination $voucherDenomination): RedirectResponse
    {
        $voucherDenomination->update($request->validated());

        return back()->with('success', 'Pecahan voucher elektrik diperbarui. Request yang sudah ada tetap memakai nilai lamanya.');
    }

    public function destroy(VoucherDenomination $voucherDenomination): RedirectResponse
    {
        $voucherDenomination->delete();

        return back()->with('success', 'Pecahan voucher elektrik dihapus. Riwayat request tidak berubah.');
    }
}
