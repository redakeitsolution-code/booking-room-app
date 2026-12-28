<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Stok nomor seri hanya untuk voucher Fisik. Nomor Elektrik digenerate saat
     * request diajukan, jadi stoknya dihapus. Nomor Elektrik yang sudah dipakai
     * tetap tersimpan di request-nya, dan budget departemen tidak berubah.
     */
    public function up(): void
    {
        if (! Schema::hasColumn('voucher_serials', 'type')) {
            return;
        }

        DB::table('voucher_serials')->where('type', 'electric')->delete();

        // Index pengganti dibuat dulu: foreign key voucher_quota_id membutuhkannya.
        Schema::table('voucher_serials', function (Blueprint $table) {
            $table->index('voucher_quota_id');
        });

        Schema::table('voucher_serials', function (Blueprint $table) {
            $table->dropIndex(['voucher_quota_id', 'type', 'denomination']);
        });

        Schema::table('voucher_serials', function (Blueprint $table) {
            $table->dropColumn(['type', 'denomination']);
        });
    }

    public function down(): void
    {
        if (Schema::hasColumn('voucher_serials', 'type')) {
            return;
        }

        Schema::table('voucher_serials', function (Blueprint $table) {
            $table->enum('type', ['physical', 'electric'])->default('physical')->after('voucher_quota_id');
            $table->unsignedBigInteger('denomination')->nullable()->after('type');
            $table->index(['voucher_quota_id', 'type', 'denomination']);
        });

        Schema::table('voucher_serials', function (Blueprint $table) {
            $table->dropIndex(['voucher_quota_id']);
        });
    }
};
