<?php

namespace App\Http\Requests\Admin;

use App\Models\VoucherPeriod;
use App\Models\VoucherSerial;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Buat / ubah periode voucher beserta jatah tiap departemen:
 * `quotas[]` = { department_id, numbers[] (nomor seri Fisik), electric_budget (Rupiah) }.
 *
 * Kuota Fisik tidak dikirim; dihitung dari banyaknya nomor seri. Pengecekan
 * terhadap request yang sudah ada dilakukan di VoucherStockService di dalam
 * transaksi + lock, supaya tidak balapan dengan request yang masuk.
 */
class VoucherPeriodRequest extends FormRequest
{
    /** Maksimal nomor seri Fisik per departemen. */
    public const MAX_NUMBERS = 1000;

    /** Batas wajar budget Elektrik per departemen (Rupiah). */
    public const MAX_BUDGET = 100_000_000_000;

    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $quotas = $this->input('quotas');

        if (is_array($quotas)) {
            foreach ($quotas as $i => $row) {
                if (! is_array($row)) {
                    continue;
                }

                if (is_array($row['numbers'] ?? null)) {
                    $numbers = array_map(fn ($n) => is_scalar($n) ? VoucherSerial::normalize((string) $n) : '', $row['numbers']);
                    $quotas[$i]['numbers'] = array_values(array_filter($numbers, fn (string $n) => $n !== ''));
                }

                // Budget kosong = departemen tidak mendapat voucher Elektrik.
                $quotas[$i]['electric_budget'] = $row['electric_budget'] ?? 0;
            }
        }

        $this->merge(['name' => trim((string) $this->input('name')), 'quotas' => $quotas]);
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'start_date' => ['required', 'date', Rule::unique('voucher_periods', 'start_date')->ignore($this->period()?->id)],
            'quotas' => ['required', 'array', 'min:1'],
            'quotas.*.department_id' => ['required', 'integer', 'distinct', 'exists:departments,id'],
            // Isi tiap nomor dicek di after(): aturan wildcard per nomor lambat untuk daftar panjang.
            'quotas.*.numbers' => ['present', 'array', 'max:'.self::MAX_NUMBERS],
            'quotas.*.electric_budget' => ['required', 'integer', 'min:0', 'max:'.self::MAX_BUDGET],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $seen = [];

                foreach ($this->input('quotas') as $i => $row) {
                    if ($error = $this->numbersError($row['numbers'], $seen)) {
                        $validator->errors()->add("quotas.{$i}.numbers", $error);
                    }
                }

                if ($seen === [] && collect($this->input('quotas'))->sum('electric_budget') < 1 && ! $this->period()) {
                    $validator->errors()->add('quotas', 'Isi nomor seri Fisik atau budget Elektrik minimal untuk 1 departemen.');
                }
            },
        ];
    }

    /**
     * @param  list<string>  $numbers
     * @param  array<string, true>  $seen  nomor yang sudah ditemui di seluruh form
     */
    private function numbersError(array $numbers, array &$seen): ?string
    {
        foreach ($numbers as $number) {
            if (mb_strlen($number) > 50) {
                return 'Nomor seri maksimal 50 karakter: '.mb_substr($number, 0, 50).'…';
            }

            if (! preg_match('/^[\x20-\x7E]+$/', $number)) {
                return "Nomor seri {$number} hanya boleh berisi huruf, angka, dan tanda baca biasa.";
            }

            if (isset($seen[$number])) {
                return "Nomor seri {$number} diisi lebih dari sekali.";
            }

            $seen[$number] = true;
        }

        return null;
    }

    private function period(): ?VoucherPeriod
    {
        return $this->route('voucherPeriod');
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Nama periode wajib diisi.',
            'name.max' => 'Nama periode maksimal 100 karakter.',
            'start_date.required' => 'Tanggal mulai wajib diisi.',
            'start_date.unique' => 'Sudah ada periode lain yang mulai di tanggal ini.',
            'quotas.required' => 'Isi nomor seri Fisik atau budget Elektrik minimal untuk 1 departemen.',
            'quotas.*.department_id.distinct' => 'Departemen tidak boleh dobel.',
            'quotas.*.numbers.max' => 'Maksimal '.self::MAX_NUMBERS.' nomor seri per departemen.',
            'quotas.*.electric_budget.integer' => 'Budget Elektrik harus berupa angka tanpa titik atau koma.',
            'quotas.*.electric_budget.min' => 'Budget Elektrik tidak boleh minus.',
            'quotas.*.electric_budget.max' => 'Budget Elektrik terlalu besar.',
        ];
    }
}
