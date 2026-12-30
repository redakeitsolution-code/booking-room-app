<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Pembatalan sebagian: satu lembar voucher Fisik bisa dibatalkan tanpa membatalkan
     * lembar lain di request yang sama.
     */
    public function up(): void
    {
        Schema::table('voucher_request_serials', function (Blueprint $table) {
            $table->timestamp('cancelled_at')->nullable();
            $table->foreignId('cancelled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('cancel_reason')->nullable();
        });
    }

    public function down(): void
    {
        // Tanpa kolomnya, lembar yang dibatalkan akan terbaca masih berlaku.
        DB::table('voucher_request_serials')->whereNotNull('cancelled_at')->delete();

        Schema::table('voucher_request_serials', function (Blueprint $table) {
            $table->dropConstrainedForeignId('cancelled_by');
            $table->dropColumn(['cancelled_at', 'cancel_reason']);
        });
    }
};
