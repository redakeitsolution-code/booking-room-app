<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateRoomRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'capacity' => ['required', 'integer', 'min:1', 'max:1000'],
            'facilities' => ['required', 'string', 'max:1000'],
            'status' => ['required', 'in:available,booked,maintenance'],
            'image' => ['nullable', 'image', 'mimes:jpeg,jpg,png,gif,webp', 'max:2048'], // 2MB max
            'description' => ['nullable', 'string', 'max:2000'],
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Nama ruangan wajib diisi.',
            'name.max' => 'Nama ruangan tidak boleh lebih dari 255 karakter.',
            'capacity.required' => 'Kapasitas wajib diisi.',
            'capacity.integer' => 'Kapasitas harus berupa angka.',
            'capacity.min' => 'Kapasitas minimal 1 orang.',
            'capacity.max' => 'Kapasitas maksimal 1000 orang.',
            'facilities.required' => 'Fasilitas wajib diisi.',
            'facilities.max' => 'Fasilitas tidak boleh lebih dari 1000 karakter.',
            'status.required' => 'Status wajib dipilih.',
            'status.in' => 'Status harus available, booked, atau maintenance.',
            'image.image' => 'File yang diupload harus berupa gambar (bukan file lain).',
            'image.mimes' => 'Format gambar tidak didukung. Gunakan format: JPEG, JPG, PNG, GIF, atau WebP.',
            'image.max' => 'Ukuran gambar terlalu besar. Maksimal ukuran file adalah 2MB. Silakan kompres atau pilih gambar lain.',
            'description.max' => 'Deskripsi tidak boleh lebih dari 2000 karakter.',
        ];
    }
}
