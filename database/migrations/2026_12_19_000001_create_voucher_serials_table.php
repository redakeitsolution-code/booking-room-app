<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Stok nomor seri voucher yang disediakan Admin per departemen per periode.
     * Nomor Elektrik terikat pecahan (`denomination`), nomor Fisik tidak.
     *
     * Nomor yang sudah dipakai request lama dimasukkan ke stok. Kuota dan budget
     * lama tidak diubah sampai Admin mengubah daftar nomornya.
     */
    public function up(): void
    {
        if (Schema::hasTable('voucher_serials')) {
            return;
        }

        Schema::create('voucher_serials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('voucher_period_id')->constrained()->cascadeOnDelete();
            $table->foreignId('voucher_quota_id')->constrained()->cascadeOnDelete();
            $table->enum('type', ['physical', 'electric']);
            $table->unsignedBigInteger('denomination')->nullable();
            $table->string('serial_number', 50);
            $table->timestamps();

            $table->unique(['voucher_period_id', 'serial_number']);
            $table->index(['voucher_quota_id', 'type', 'denomination']);
        });

        DB::table('voucher_requests as r')
            ->join('voucher_quotas as q', 'q.id', '=', 'r.voucher_quota_id')
            ->where('r.status', '!=', 'cancelled')
            ->whereNotNull('r.serial_number')
            ->orderBy('r.id')
            ->select(['r.id', 'q.voucher_period_id', 'r.voucher_quota_id', 'r.type', 'r.denomination', 'r.serial_number'])
            ->chunk(500, fn ($rows) => DB::table('voucher_serials')->insertOrIgnore(
                $rows->map(fn ($r) => [
                    'voucher_period_id' => $r->voucher_period_id,
                    'voucher_quota_id' => $r->voucher_quota_id,
                    'type' => $r->type,
                    'denomination' => $r->denomination,
                    'serial_number' => $r->serial_number,
                    'created_at' => now(),
                    'updated_at' => now(),
                ])->all()
            ));
    }

    public function down(): void
    {
        Schema::dropIfExists('voucher_serials');
    }
};
