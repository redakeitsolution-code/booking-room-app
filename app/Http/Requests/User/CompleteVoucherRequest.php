<?php

namespace App\Http\Requests\User;

use App\Models\VoucherRequest;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Form penyelesaian voucher. Dipakai pemilik request maupun Admin / Sub Admin
 * (otorisasi lewat VoucherRequestPolicy::complete di controller).
 * Voucher Elektrik tidak mengisi nominal: nominal otomatis = nominal yang diajukan.
 */
class CompleteVoucherRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'hull_number' => trim((string) $this->input('hull_number')),
            'driver_name' => trim((string) $this->input('driver_name')),
        ]);
    }

    public function rules(): array
    {
        /** @var VoucherRequest|null $voucher */
        $voucher = $this->route('voucherRequest');
        $isElectric = $voucher instanceof VoucherRequest && $voucher->isElectric();

        return [
            'nominal' => $isElectric ? ['nullable'] : ['required', 'integer', 'min:1', 'max:100000000'],
            'hull_number' => ['required', 'string', 'max:50'],
            'driver_name' => ['required', 'string', 'max:100'],
            'photo' => ['required', 'image', 'mimes:jpeg,jpg,png,webp', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'nominal.required' => 'Nominal wajib diisi.',
            'nominal.integer' => 'Nominal harus berupa angka (Rupiah, tanpa desimal).',
            'nominal.min' => 'Nominal minimal Rp 1.',
            'nominal.max' => 'Nominal terlalu besar.',
            'hull_number.required' => 'Nomor lambung wajib diisi.',
            'hull_number.max' => 'Nomor lambung maksimal 50 karakter.',
            'driver_name.required' => 'Nama driver wajib diisi.',
            'driver_name.max' => 'Nama driver maksimal 100 karakter.',
            'photo.required' => 'Foto wajib diupload.',
            'photo.image' => 'File harus berupa gambar.',
            'photo.mimes' => 'Format foto harus JPG, PNG, atau WEBP.',
            'photo.max' => 'Ukuran foto maksimal 2 MB.',
        ];
    }
}
