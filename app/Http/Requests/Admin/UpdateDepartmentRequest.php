<?php

namespace App\Http\Requests\Admin;

use App\Models\Department;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateDepartmentRequest extends FormRequest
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
        $department = $this->route('department');

        return [
            'code' => ['required', 'string', 'max:20', 'regex:/^[A-Z0-9_-]+$/', Rule::unique('departments', 'code')->ignore($department)],
            'name' => ['required', 'string', 'max:255', Rule::unique('departments', 'name')->ignore($department)],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * Kode yang sudah tersimpan di data booking tidak boleh diganti,
     * karena booking lama akan kehilangan departemennya.
     */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                /** @var Department $department */
                $department = $this->route('department');

                if ($this->input('code') !== $department->code && $department->hasBookings()) {
                    $validator->errors()->add('code', 'Kode tidak bisa diubah karena departemen sudah dipakai di data booking.');
                }
            },
        ];
    }

    public function messages(): array
    {
        return (new StoreDepartmentRequest)->messages();
    }
}
