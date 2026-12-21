<?php

namespace App\Http\Requests\Admin;

use App\Models\VoucherDenomination;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class VoucherDenominationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        /** @var VoucherDenomination|null $current */
        $current = $this->route('voucherDenomination');

        return [
            'amount' => ['required', 'integer', 'min:1000', 'max:100000000', Rule::unique('voucher_denominations', 'amount')->ignore($current?->id)],
            'is_active' => ['required', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'amount.required' => 'Nilai pecahan wajib diisi.',
            'amount.integer' => 'Nilai pecahan harus berupa angka Rupiah tanpa desimal.',
            'amount.min' => 'Nilai pecahan minimal Rp 1.000.',
            'amount.max' => 'Nilai pecahan terlalu besar.',
            'amount.unique' => 'Pecahan dengan nilai ini sudah ada.',
        ];
    }
}
