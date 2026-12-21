<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Pecahan voucher elektrik (global), contoh Rp 100.000 / 200.000 / 300.000.
     *
     * Request menyimpan nilai pecahan sebagai angka (snapshot), bukan FK,
     * sehingga pecahan boleh diubah atau dihapus tanpa merusak riwayat.
     * Data awal diisi di sini supaya server yang hanya menjalankan
     * `migrate --force` langsung punya pilihan pecahan.
     */
    public function up(): void
    {
        if (! Schema::hasTable('voucher_denominations')) {
            Schema::create('voucher_denominations', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('amount')->unique();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (DB::table('voucher_denominations')->count() === 0) {
            $now = now();

            DB::table('voucher_denominations')->insert(array_map(
                fn (int $amount) => ['amount' => $amount, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
                [100000, 200000, 300000],
            ));
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('voucher_denominations');
    }
};
