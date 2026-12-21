<?php

use Carbon\Carbon;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Periode voucher tidak lagi punya tanggal selesai. Periode aktif sejak
     * tanggal mulai sampai sehari sebelum periode berikutnya dimulai, jadi
     * tanggal mulai harus unik.
     */
    public function up(): void
    {
        if (! Schema::hasColumn('voucher_periods', 'end_date')) {
            return;
        }

        Schema::table('voucher_periods', function (Blueprint $table) {
            $table->dropIndex(['start_date', 'end_date']);
        });

        Schema::table('voucher_periods', function (Blueprint $table) {
            $table->dropColumn('end_date');
            $table->unique('start_date');
        });
    }

    public function down(): void
    {
        if (Schema::hasColumn('voucher_periods', 'end_date')) {
            return;
        }

        Schema::table('voucher_periods', function (Blueprint $table) {
            $table->dropUnique(['start_date']);
            $table->date('end_date')->nullable()->after('start_date');
        });

        // Kembalikan tanggal selesai: sehari sebelum periode berikutnya, atau tanggal mulai sendiri.
        $periods = DB::table('voucher_periods')->orderBy('start_date')->get(['id', 'start_date']);

        foreach ($periods as $i => $period) {
            $next = $periods[$i + 1] ?? null;
            $end = $next ? Carbon::parse($next->start_date)->subDay()->toDateString() : $period->start_date;
            DB::table('voucher_periods')->where('id', $period->id)->update(['end_date' => $end]);
        }

        Schema::table('voucher_periods', function (Blueprint $table) {
            $table->date('end_date')->nullable(false)->change();
            $table->index(['start_date', 'end_date']);
        });
    }
};
