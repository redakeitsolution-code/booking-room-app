<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Nominal voucher Elektrik sekarang diisi bebas oleh user, jadi daftar pecahan
     * tidak dipakai lagi. Nominal request lama tetap tersimpan di `voucher_requests.amount`.
     */
    public function up(): void
    {
        Schema::dropIfExists('voucher_denominations');
    }

    public function down(): void
    {
        if (Schema::hasTable('voucher_denominations')) {
            return;
        }

        Schema::create('voucher_denominations', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('amount')->unique();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        $now = now();
        DB::table('voucher_denominations')->insert(array_map(
            fn (int $amount) => ['amount' => $amount, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
            [100000, 200000, 300000],
        ));
    }
};
