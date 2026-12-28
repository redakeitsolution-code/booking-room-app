<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Satu baris kuota (periode + departemen) memegang dua jatah:
     * - `quota`: jumlah lembar voucher Fisik (sudah ada),
     * - `electric_budget`: budget voucher Elektrik dalam Rupiah.
     */
    public function up(): void
    {
        if (Schema::hasColumn('voucher_quotas', 'electric_budget')) {
            return;
        }

        Schema::table('voucher_quotas', function (Blueprint $table) {
            $table->unsignedBigInteger('electric_budget')->default(0)->after('quota');
        });
    }

    public function down(): void
    {
        if (! Schema::hasColumn('voucher_quotas', 'electric_budget')) {
            return;
        }

        Schema::table('voucher_quotas', function (Blueprint $table) {
            $table->dropColumn('electric_budget');
        });
    }
};
