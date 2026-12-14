<?php

namespace App\Http\Requests\Admin;

use App\Models\VoucherPeriod;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * Buat / ubah periode voucher beserta kuota tiap departemen.
 * Pengecekan "kuota tidak boleh di bawah yang terpakai" dilakukan di controller
 * di dalam transaksi + lock, supaya tidak balapan dengan request yang masuk.
 */
class VoucherPeriodRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge(['name' => trim((string) $this->input('name'))]);
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'quotas' => ['required', 'array', 'min:1'],
            'quotas.*.department_id' => ['required', 'integer', 'distinct', 'exists:departments,id'],
            'quotas.*.quota' => ['required', 'integer', 'min:0', 'max:100000'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                /** @var VoucherPeriod|null $current */
                $current = $this->route('voucherPeriod');

                $clash = VoucherPeriod::overlapping(
                    $this->date('start_date')->toDateString(),
                    $this->date('end_date')->toDateString(),
                    $current?->id,
                )->first();

                if ($clash) {
                    $validator->errors()->add(
                        'start_date',
                        "Tanggal bertabrakan dengan periode \"{$clash->name}\" ({$clash->start_date->format('d/m/Y')} – {$clash->end_date->format('d/m/Y')}). Periode tidak boleh tumpang tindih."
                    );
                }

                $total = collect($this->input('quotas', []))->sum(fn ($q) => (int) ($q['quota'] ?? 0));

                if ($total < 1) {
                    $validator->errors()->add('quotas', 'Isi kuota minimal untuk 1 departemen.');
                }
            },
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Nama periode wajib diisi.',
            'name.max' => 'Nama periode maksimal 100 karakter.',
            'start_date.required' => 'Tanggal mulai wajib diisi.',
            'end_date.required' => 'Tanggal selesai wajib diisi.',
            'end_date.after_or_equal' => 'Tanggal selesai tidak boleh sebelum tanggal mulai.',
            'quotas.required' => 'Isi kuota minimal untuk 1 departemen.',
            'quotas.*.quota.required' => 'Kuota wajib diisi (isi 0 bila tidak dapat voucher).',
            'quotas.*.quota.integer' => 'Kuota harus berupa angka bulat.',
            'quotas.*.quota.min' => 'Kuota tidak boleh negatif.',
            'quotas.*.department_id.distinct' => 'Departemen tidak boleh dobel.',
        ];
    }
}
