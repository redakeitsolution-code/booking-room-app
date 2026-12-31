<?php

namespace App\Http\Requests\User;

use App\Models\VoucherRequest;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Form penyelesaian voucher. Dipakai pemilik request maupun Admin / Sub Admin
 * (otorisasi lewat VoucherRequestPolicy::complete di controller).
 * `sheets`: satu isian per lembar Fisik, urut sesuai VoucherRequest::sheets().
 * Voucher Elektrik tidak mengisi nominal: nominal otomatis = nominal yang diajukan.
 */
class CompleteVoucherRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        /** @var VoucherRequest $voucher */
        $voucher = $this->route('voucherRequest');

        return [
            'sheets' => ['required', 'array', 'list', 'size:'.$voucher->sheetCount()],
            'sheets.*.nominal' => $voucher->isElectric() ? ['nullable'] : ['required', 'integer', 'min:1', 'max:100000000'],
            'sheets.*.hull_number' => ['required', 'string', 'max:50'],
            'sheets.*.driver_name' => ['required', 'string', 'max:100'],
            'sheets.*.photo' => ['required', 'image', 'mimes:jpeg,jpg,png,webp', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'sheets.required' => 'Form penyelesaian wajib diisi.',
            'sheets.size' => 'Isi form penyelesaian untuk semua lembar (:size).',
            'sheets.*.nominal.required' => 'Nominal wajib diisi.',
            'sheets.*.nominal.integer' => 'Nominal harus berupa angka (Rupiah, tanpa desimal).',
            'sheets.*.nominal.min' => 'Nominal minimal Rp 1.',
            'sheets.*.nominal.max' => 'Nominal terlalu besar.',
            'sheets.*.hull_number.required' => 'Nomor lambung wajib diisi.',
            'sheets.*.hull_number.max' => 'Nomor lambung maksimal 50 karakter.',
            'sheets.*.driver_name.required' => 'Nama driver wajib diisi.',
            'sheets.*.driver_name.max' => 'Nama driver maksimal 100 karakter.',
            'sheets.*.photo.required' => 'Foto wajib diupload.',
            'sheets.*.photo.image' => 'File harus berupa gambar.',
            'sheets.*.photo.mimes' => 'Format foto harus JPG, PNG, atau WEBP.',
            'sheets.*.photo.max' => 'Ukuran foto maksimal 2 MB.',
        ];
    }
}
