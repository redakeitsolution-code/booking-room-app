<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Feedback 30 Desember 2026: tiap lembar voucher Fisik adalah satu perjalanan, dengan
     * tanggal, rute, dan data penyelesaian (nominal, nomor lambung, driver, foto) sendiri.
     *
     * Request lama tidak diisi ulang: kolom yang kosong dibaca dari `voucher_requests`
     * (lihat VoucherRequest::sheets()).
     */
    public function up(): void
    {
        Schema::table('voucher_request_serials', function (Blueprint $table) {
            $table->date('usage_date')->nullable()->after('serial_number');
            $table->string('location_from')->nullable()->after('usage_date');
            $table->string('location_to')->nullable()->after('location_from');
            $table->unsignedBigInteger('nominal')->nullable()->after('location_to');
            $table->string('hull_number', 50)->nullable()->after('nominal');
            $table->string('driver_name', 100)->nullable()->after('hull_number');
            $table->string('photo_path')->nullable()->after('driver_name');
        });
    }

    /** Data per lembar hilang; `voucher_requests` tetap menyimpan perjalanan pertama dan total nominal. */
    public function down(): void
    {
        Schema::table('voucher_request_serials', function (Blueprint $table) {
            $table->dropColumn(['usage_date', 'location_from', 'location_to', 'nominal', 'hull_number', 'driver_name', 'photo_path']);
        });
    }
};
