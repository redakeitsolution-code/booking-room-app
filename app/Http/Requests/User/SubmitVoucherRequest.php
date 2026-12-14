<?php

namespace App\Http\Requests\User;

use Illuminate\Foundation\Http\FormRequest;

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
    }

    public function rules(): array
    {
        return [
            'department_id' => ['required', 'integer', 'exists:departments,id'],
            'date_from' => ['required', 'date', 'after_or_equal:today'],
            'date_to' => ['required', 'date', 'after_or_equal:date_from'],
            'location_from' => ['required', 'string', 'max:255'],
            'location_to' => ['required', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'department_id.required' => 'Departemen wajib dipilih.',
            'department_id.exists' => 'Departemen tidak ditemukan.',
            'date_from.required' => 'Date From wajib diisi.',
            'date_from.after_or_equal' => 'Date From tidak boleh sebelum hari ini.',
            'date_to.required' => 'Date To wajib diisi.',
            'date_to.after_or_equal' => 'Date To tidak boleh sebelum Date From.',
            'location_from.required' => 'Location From wajib diisi.',
            'location_from.max' => 'Location From maksimal 255 karakter.',
            'location_to.required' => 'Location To wajib diisi.',
            'location_to.max' => 'Location To maksimal 255 karakter.',
        ];
    }
}
