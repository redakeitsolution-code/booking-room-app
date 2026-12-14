<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDepartmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'code' => strtoupper(trim((string) $this->input('code'))),
            'name' => trim((string) $this->input('name')),
        ]);
    }

    public function rules(): array
    {
        return [
            'code' => ['required', 'string', 'max:20', 'regex:/^[A-Z0-9_-]+$/', Rule::unique('departments', 'code')],
            'name' => ['required', 'string', 'max:255', Rule::unique('departments', 'name')],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'code.required' => 'Kode departemen wajib diisi.',
            'code.max' => 'Kode departemen maksimal 20 karakter.',
            'code.regex' => 'Kode hanya boleh berisi huruf, angka, tanda hubung (-), dan garis bawah (_).',
            'code.unique' => 'Kode departemen sudah dipakai.',
            'name.required' => 'Nama departemen wajib diisi.',
            'name.max' => 'Nama departemen maksimal 255 karakter.',
            'name.unique' => 'Nama departemen sudah dipakai.',
        ];
    }
}
