<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Request voucher dari user: Pending → On Progress → Done, atau Cancelled.
     */
    public function up(): void
    {
        if (Schema::hasTable('voucher_requests')) {
            return;
        }

        Schema::create('voucher_requests', function (Blueprint $table) {
            $table->id();
            // restrict: riwayat dan hitungan kuota tidak boleh hilang diam-diam
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->foreignId('voucher_quota_id')->constrained()->restrictOnDelete();

            $table->date('date_from');
            $table->date('date_to');
            $table->string('location_from');
            $table->string('location_to');

            $table->enum('status', ['pending', 'on_progress', 'done', 'cancelled'])->default('pending');

            $table->foreignId('validated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('validated_at')->nullable();

            // Form penyelesaian
            $table->unsignedBigInteger('nominal')->nullable();
            $table->string('hull_number', 50)->nullable();
            $table->string('driver_name', 100)->nullable();
            $table->string('photo_path')->nullable();
            $table->foreignId('completed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('completed_at')->nullable();

            $table->foreignId('cancelled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('cancelled_at')->nullable();
            $table->text('cancel_reason')->nullable();

            $table->timestamps();

            $table->index(['voucher_quota_id', 'status']);
            $table->index(['user_id', 'status']);
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('voucher_requests');
    }
};
