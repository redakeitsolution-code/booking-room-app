<?php

namespace App\Http\Requests\User;

use App\Models\VoucherRequest;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Request voucher: pilih jenis (Fisik / Elektrik) → departemen → nomor seri
 * (Fisik) atau pecahan (Elektrik), lalu satu tanggal dan lokasi. Ketersediaan
 * nomor, pecahan aktif, dan sisa kuota / budget dicek di VoucherRequestService
 * di dalam transaksi.
 */
class SubmitVoucherRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'location_from' => trim((string) $this->input('location_from')),
            'location_to' => trim((string) $this->input('location_to')),
        ]);

        // Isian milik jenis lain diabaikan.
        $this->merge($this->input('type') === VoucherRequest::TYPE_ELECTRIC ? ['serial_number' => null] : ['denomination' => null]);
    }

    public function rules(): array
    {
        return [
            'type' => ['required', Rule::in(VoucherRequest::TYPES)],
            'department_id' => ['required', 'integer', 'exists:departments,id'],
            'denomination' => ['nullable', 'required_if:type,'.VoucherRequest::TYPE_ELECTRIC, 'integer', 'min:1'],
            'serial_number' => ['nullable', 'required_if:type,'.VoucherRequest::TYPE_PHYSICAL, 'string', 'max:50'],
            'usage_date' => ['required', 'date', 'after_or_equal:today'],
            'location_from' => ['required', 'string', 'max:255'],
            'location_to' => ['required', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'type.required' => 'Jenis voucher wajib dipilih.',
            'type.in' => 'Jenis voucher harus Fisik atau Elektrik.',
            'department_id.required' => 'Departemen wajib dipilih.',
            'department_id.exists' => 'Departemen tidak ditemukan.',
            'denomination.required_if' => 'Pecahan wajib dipilih untuk voucher elektrik.',
            'denomination.integer' => 'Pecahan tidak valid.',
            'serial_number.required_if' => 'Nomor seri wajib dipilih untuk voucher fisik.',
            'usage_date.required' => 'Tanggal wajib diisi.',
            'usage_date.after_or_equal' => 'Tanggal tidak boleh sebelum hari ini.',
            'location_from.required' => 'Location From wajib diisi.',
            'location_from.max' => 'Location From maksimal 255 karakter.',
            'location_to.required' => 'Location To wajib diisi.',
            'location_to.max' => 'Location To maksimal 255 karakter.',
        ];
    }
}
