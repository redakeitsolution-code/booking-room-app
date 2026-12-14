<?php

namespace App\Http\Requests\User;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreBookingRequest extends FormRequest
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
            'room_id' => ['required', 'exists:rooms,id'],
            'booker_name' => ['required', 'string', 'max:255'],
            'department' => [
                'required',
                'string',
                'max:100',
                Rule::exists('departments', 'code')->where('is_active', true),
            ],
            'participants_count' => ['required', 'integer', 'min:1', 'max:1000'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'date' => ['required', 'date', 'after_or_equal:today'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'participants_list' => ['required', 'string', 'max:2000'],
            'purpose' => ['nullable', 'string', 'max:500'],
            'remarks' => ['nullable', 'string', 'max:2000'],
            'additional_items' => ['nullable', 'array'],
            'additional_items.*.item_name' => ['required_with:additional_items', 'string', 'max:255'],
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'room_id.required' => 'Ruangan wajib dipilih.',
            'room_id.exists' => 'Ruangan yang dipilih tidak ditemukan.',
            'booker_name.required' => 'Nama pemesan wajib diisi.',
            'booker_name.max' => 'Nama pemesan tidak boleh lebih dari 255 karakter.',
            'department.required' => 'Departemen wajib dipilih.',
            'department.max' => 'Departemen tidak boleh lebih dari 100 karakter.',
            'department.exists' => 'Departemen yang dipilih tidak valid atau sudah tidak aktif.',
            'participants_count.required' => 'Jumlah peserta wajib diisi.',
            'participants_count.integer' => 'Jumlah peserta harus berupa angka.',
            'participants_count.min' => 'Jumlah peserta minimal 1 orang.',
            'participants_count.max' => 'Jumlah peserta maksimal 1000 orang.',
            'title.required' => 'Judul meeting wajib diisi.',
            'title.max' => 'Judul tidak boleh lebih dari 255 karakter.',
            'date.required' => 'Tanggal wajib dipilih.',
            'date.date' => 'Format tanggal tidak valid.',
            'date.after_or_equal' => 'Tanggal tidak boleh di masa lalu.',
            'start_time.required' => 'Jam mulai wajib diisi.',
            'start_time.date_format' => 'Format jam mulai tidak valid.',
            'end_time.required' => 'Jam selesai wajib diisi.',
            'end_time.date_format' => 'Format jam selesai tidak valid.',
            'end_time.after' => 'Jam selesai harus setelah jam mulai.',
            'participants_list.required' => 'Daftar peserta wajib diisi.',
            'participants_list.max' => 'Daftar peserta tidak boleh lebih dari 2000 karakter.',
            'description.max' => 'Deskripsi tidak boleh lebih dari 2000 karakter.',
            'purpose.max' => 'Tujuan tidak boleh lebih dari 500 karakter.',
            'remarks.max' => 'Catatan tidak boleh lebih dari 2000 karakter.',
        ];
    }
}
