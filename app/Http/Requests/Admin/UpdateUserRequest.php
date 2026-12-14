<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\Rule;

class UpdateUserRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        // TODO: Add proper authorization check (admin only)
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $userId = $this->route('user');

        $rules = [
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'nullable', 
                'string', 
                'email', 
                'max:255', 
                Rule::unique('users', 'email')->ignore($userId)
            ],
            'password' => ['nullable', 'confirmed', Password::min(8)],
            'role' => ['required', 'in:admin,sub_admin,user'],
            'events_access' => [Rule::requiredIf(fn () => $this->role !== 'admin'), Rule::in(['none', 'view', 'participate', 'manage'])],
            // Sub Admin wajib memegang minimal 1 departemen
            'department_ids' => ['required_if:role,sub_admin', 'array'],
            'department_ids.*' => ['integer', 'distinct', 'exists:departments,id'],
        ];

        // User & Sub Admin login dengan personal_number
        if (in_array($this->role, ['user', 'sub_admin'], true)) {
            $rules['personal_number'] = [
                'required', 
                'string', 
                'max:8', 
                'regex:/^\d+$/', 
                Rule::unique('users', 'personal_number')->ignore($userId)
            ];
        } else {
            // Admin requires email
            $rules['email'] = [
                'required', 
                'string', 
                'email', 
                'max:255', 
                Rule::unique('users', 'email')->ignore($userId)
            ];
        }

        return $rules;
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Nama lengkap wajib diisi.',
            'name.max' => 'Nama tidak boleh lebih dari 255 karakter.',
            'email.required' => 'Email wajib diisi untuk admin.',
            'email.email' => 'Format email tidak valid.',
            'email.unique' => 'Email sudah digunakan oleh user lain.',
            'personal_number.max' => 'Personal Number maksimal 8 digit.',
            'personal_number.regex' => 'Personal Number harus berupa angka.',
            'personal_number.unique' => 'Personal Number sudah digunakan oleh user lain.',
            'password.min' => 'Password minimal 8 karakter.',
            'password.confirmed' => 'Konfirmasi password tidak cocok.',
            'role.required' => 'Role wajib dipilih.',
            'role.in' => 'Role harus Admin, Sub Admin, atau User.',
            'personal_number.required' => 'Personal Number wajib diisi untuk User dan Sub Admin.',
            'department_ids.required_if' => 'Pilih minimal 1 departemen untuk Sub Admin.',
            'department_ids.*.exists' => 'Departemen yang dipilih tidak ditemukan.',
        ];
    }
}
