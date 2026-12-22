<?php

namespace App\Http\Requests\User;

use App\Models\VoucherRequest;
use App\Models\VoucherSerial;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Request voucher: pilih jenis (Fisik / Elektrik) → departemen → nomor seri tiap
 * lembar (Fisik) atau nominal (Elektrik), lalu satu tanggal dan lokasi.
 * Ketersediaan nomor dan sisa kuota / budget dicek di VoucherRequestService di
 * dalam transaksi.
 */
class SubmitVoucherRequest extends FormRequest
{
    /** Batas wajar nominal satu voucher Elektrik (Rupiah). */
    public const MAX_AMOUNT = 100_000_000_000;

    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $serials = $this->input('serial_numbers');

        $this->merge([
            'location_from' => trim((string) $this->input('location_from')),
            'location_to' => trim((string) $this->input('location_to')),
            'serial_numbers' => is_array($serials)
                ? array_values(array_map(fn ($n) => is_scalar($n) ? VoucherSerial::normalize((string) $n) : $n, $serials))
                : $serials,
        ]);

        // Isian milik jenis lain diabaikan.
        $this->merge($this->input('type') === VoucherRequest::TYPE_ELECTRIC ? ['serial_numbers' => null] : ['amount' => null]);
    }

    public function rules(): array
    {
        return [
            'type' => ['required', Rule::in(VoucherRequest::TYPES)],
            'department_id' => ['required', 'integer', 'exists:departments,id'],
            'amount' => ['nullable', 'required_if:type,'.VoucherRequest::TYPE_ELECTRIC, 'integer', 'min:1', 'max:'.self::MAX_AMOUNT],
            'serial_numbers' => ['nullable', 'required_if:type,'.VoucherRequest::TYPE_PHYSICAL, 'array', 'min:1'],
            'serial_numbers.*' => ['required', 'string', 'max:50', 'distinct'],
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
            'amount.required_if' => 'Nominal wajib diisi untuk voucher elektrik.',
            'amount.integer' => 'Nominal harus berupa angka tanpa titik atau koma.',
            'amount.min' => 'Nominal minimal Rp 1.',
            'amount.max' => 'Nominal terlalu besar.',
            'serial_numbers.required_if' => 'Nomor seri wajib dipilih untuk voucher fisik.',
            'serial_numbers.min' => 'Pilih minimal 1 lembar voucher fisik.',
            'serial_numbers.*.required' => 'Nomor seri tiap lembar wajib dipilih.',
            'serial_numbers.*.max' => 'Nomor seri maksimal 50 karakter.',
            'serial_numbers.*.distinct' => 'Nomor seri yang sama dipilih lebih dari sekali.',
            'usage_date.required' => 'Tanggal wajib diisi.',
            'usage_date.after_or_equal' => 'Tanggal tidak boleh sebelum hari ini.',
            'location_from.required' => 'Location From wajib diisi.',
            'location_from.max' => 'Location From maksimal 255 karakter.',
            'location_to.required' => 'Location To wajib diisi.',
            'location_to.max' => 'Location To maksimal 255 karakter.',
        ];
    }
}
