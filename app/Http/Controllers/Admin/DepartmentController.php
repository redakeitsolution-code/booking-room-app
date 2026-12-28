<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreDepartmentRequest;
use App\Http\Requests\Admin\UpdateDepartmentRequest;
use App\Models\Department;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class DepartmentController extends Controller
{
    public function index(): Response
    {
        $departments = Department::query()
            ->withCount(['bookings', 'voucherQuotas', 'managers'])
            ->orderBy('code')
            ->get()
            ->map(fn (Department $d) => [
                'id' => $d->id,
                'code' => $d->code,
                'name' => $d->name,
                'is_active' => $d->is_active,
                'bookings_count' => $d->bookings_count,
                'voucher_quotas_count' => $d->voucher_quotas_count,
                'managers_count' => $d->managers_count,
            ]);

        return Inertia::render('Admin/Departments/Index', [
            'departments' => $departments,
        ]);
    }

    public function store(StoreDepartmentRequest $request): RedirectResponse
    {
        Department::create([
            ...$request->validated(),
            'is_active' => $request->boolean('is_active', true),
        ]);

        return redirect()->route('admin.departments.index')->with('success', 'Departemen berhasil ditambahkan.');
    }

    public function update(UpdateDepartmentRequest $request, Department $department): RedirectResponse
    {
        $department->update([
            ...$request->validated(),
            'is_active' => $request->boolean('is_active', $department->is_active),
        ]);

        return redirect()->route('admin.departments.index')->with('success', 'Departemen diperbarui.');
    }

    public function destroy(Department $department): RedirectResponse
    {
        if ($department->isInUse()) {
            return redirect()->back()->with('error', 'Departemen sudah dipakai (booking, kuota voucher, atau Sub Admin). Nonaktifkan saja agar tidak muncul lagi di pilihan.');
        }

        $department->delete();

        return redirect()->route('admin.departments.index')->with('success', 'Departemen dihapus.');
    }
}
