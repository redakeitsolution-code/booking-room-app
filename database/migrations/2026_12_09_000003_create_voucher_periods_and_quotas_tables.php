<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Periode voucher dan kuota per departemen di tiap periode.
     */
    public function up(): void
    {
        if (! Schema::hasTable('voucher_periods')) {
            Schema::create('voucher_periods', function (Blueprint $table) {
                $table->id();
                $table->string('name', 100);
                $table->date('start_date');
                $table->date('end_date');
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();

                $table->index(['start_date', 'end_date']);
            });
        }

        if (! Schema::hasTable('voucher_quotas')) {
            Schema::create('voucher_quotas', function (Blueprint $table) {
                $table->id();
                $table->foreignId('voucher_period_id')->constrained()->cascadeOnDelete();
                $table->foreignId('department_id')->constrained()->restrictOnDelete();
                $table->unsignedInteger('quota');
                $table->timestamps();

                $table->unique(['voucher_period_id', 'department_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('voucher_quotas');
        Schema::dropIfExists('voucher_periods');
    }
};
