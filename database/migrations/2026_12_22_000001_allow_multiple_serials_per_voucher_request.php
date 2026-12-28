<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Feedback 22 Desember 2026:
     * - Satu request Fisik boleh berisi beberapa lembar. Nomor serinya pindah ke tabel
     *   `voucher_request_serials`, banyaknya lembar di `voucher_requests.quantity`.
     *   Kolom `voucher_requests.serial_number` sekarang hanya untuk Nomor Request Elektrik.
     * - Nominal Elektrik diisi bebas oleh user, bukan pecahan: `denomination` menjadi `amount`.
     */
    public function up(): void
    {
        if (! Schema::hasTable('voucher_request_serials')) {
            Schema::create('voucher_request_serials', function (Blueprint $table) {
                $table->id();
                $table->foreignId('voucher_request_id')->constrained()->cascadeOnDelete();
                $table->string('serial_number', 50);
                $table->timestamps();

                $table->unique(['voucher_request_id', 'serial_number']);
                $table->index('serial_number');
            });
        }

        if (! Schema::hasColumn('voucher_requests', 'quantity')) {
            Schema::table('voucher_requests', function (Blueprint $table) {
                $table->unsignedInteger('quantity')->default(1)->after('type');
            });
        }

        if (Schema::hasColumn('voucher_requests', 'denomination')) {
            Schema::table('voucher_requests', function (Blueprint $table) {
                $table->renameColumn('denomination', 'amount');
            });
        }

        // Nomor seri request Fisik yang sudah ada (satu per request) dipindah ke tabel baru.
        DB::transaction(function () {
            $physical = fn () => DB::table('voucher_requests')->where('type', 'physical')->whereNotNull('serial_number');

            DB::table('voucher_request_serials')->insertUsing(
                ['voucher_request_id', 'serial_number', 'created_at', 'updated_at'],
                $physical()->select('id', 'serial_number', 'created_at', 'updated_at'),
            );

            $physical()->update(['serial_number' => null]);
        });
    }

    /**
     * Kolom lama hanya muat satu nomor: request Fisik mendapat kembali nomor pertamanya,
     * nomor lembar berikutnya hilang.
     */
    public function down(): void
    {
        if (Schema::hasTable('voucher_request_serials')) {
            DB::table('voucher_requests')
                ->where('type', 'physical')
                ->whereNull('serial_number')
                ->update(['serial_number' => DB::raw(
                    '(SELECT s.serial_number FROM voucher_request_serials s WHERE s.voucher_request_id = voucher_requests.id ORDER BY s.id LIMIT 1)'
                )]);

            Schema::drop('voucher_request_serials');
        }

        if (Schema::hasColumn('voucher_requests', 'amount')) {
            Schema::table('voucher_requests', function (Blueprint $table) {
                $table->renameColumn('amount', 'denomination');
            });
        }

        if (Schema::hasColumn('voucher_requests', 'quantity')) {
            Schema::table('voucher_requests', function (Blueprint $table) {
                $table->dropColumn('quantity');
            });
        }
    }
};
