<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateEventBatchRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'specialty' => ['nullable', 'string', 'max:255'],
            'session_date' => ['required', 'date'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'sessions_count' => ['required', 'integer', 'min:1', 'max:255'],
            'material' => ['nullable', 'string', 'max:10000'],
            'max_participants' => ['required_unless:unlimited_capacity,true', 'nullable', 'integer', 'min:1', 'max:100000'],
            'unlimited_capacity' => ['sometimes', 'boolean'],
            'allow_cross_batch_duplicate' => ['sometimes', 'boolean'],
            'allow_cross_event_enrollment' => ['sometimes', 'boolean'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if ($this->boolean('unlimited_capacity')) {
            $this->merge(['max_participants' => null]);
        }
    }
}
