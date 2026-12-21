<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * - `type`: physical (Fisik) | electric (Elektrik). Request lama = physical.
     * - `denomination`: pecahan Elektrik (Rupiah) yang dipilih user; memotong budget.
     * - `serial_number`: Fisik diisi manual saat validasi, Elektrik digenerate.
     * - Date From–To menjadi satu tanggal: `date_from` → `usage_date`, `date_to` dihapus.
     */
    public function up(): void
    {
        if (! Schema::hasColumn('voucher_requests', 'type')) {
            Schema::table('voucher_requests', function (Blueprint $table) {
                $table->enum('type', ['physical', 'electric'])->default('physical')->after('voucher_quota_id');
                $table->unsignedBigInteger('denomination')->nullable()->after('type');
                $table->string('serial_number', 50)->nullable()->after('status');

                $table->index(['voucher_quota_id', 'type', 'status']);
                $table->index('serial_number');
            });
        }

        if (Schema::hasColumn('voucher_requests', 'date_from')) {
            Schema::table('voucher_requests', function (Blueprint $table) {
                $table->renameColumn('date_from', 'usage_date');
            });

            Schema::table('voucher_requests', function (Blueprint $table) {
                $table->dropColumn('date_to');
                $table->index('usage_date');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('voucher_requests', 'usage_date')) {
            Schema::table('voucher_requests', function (Blueprint $table) {
                $table->dropIndex(['usage_date']);
                $table->renameColumn('usage_date', 'date_from');
            });

            Schema::table('voucher_requests', function (Blueprint $table) {
                $table->date('date_to')->nullable()->after('date_from');
            });

            DB::table('voucher_requests')->update(['date_to' => DB::raw('date_from')]);

            Schema::table('voucher_requests', function (Blueprint $table) {
                $table->date('date_to')->nullable(false)->change();
            });
        }

        if (Schema::hasColumn('voucher_requests', 'type')) {
            Schema::table('voucher_requests', function (Blueprint $table) {
                $table->dropIndex(['voucher_quota_id', 'type', 'status']);
                $table->dropIndex(['serial_number']);
                $table->dropColumn(['type', 'denomination', 'serial_number']);
            });
        }
    }
};
