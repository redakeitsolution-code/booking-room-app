<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Approval bertahap, nomor request, dan audit trail untuk Booking Internal,
     * Booking Eksternal, dan Lembur.
     */
    public function up(): void
    {
        Schema::create('request_number_sequences', function (Blueprint $table) {
            $table->id();
            $table->string('type', 20);
            $table->foreignId('department_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('year');
            $table->unsignedTinyInteger('month');
            $table->unsignedInteger('last_number')->default(0);

            $table->unique(['type', 'department_id', 'year', 'month'], 'request_number_sequences_period_unique');
        });

        Schema::create('approval_requests', function (Blueprint $table) {
            $table->id();
            $table->string('request_number', 50)->unique();
            $table->string('type', 20);
            $table->string('approvable_type', 50);
            $table->unsignedBigInteger('approvable_id');
            $table->foreignId('requester_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('department_id')->constrained()->restrictOnDelete();
            $table->foreignId('head_user_id')->constrained('users')->restrictOnDelete();
            $table->string('status', 20)->default('pending');
            $table->timestamp('finished_at')->nullable();
            $table->timestamps();

            $table->unique(['approvable_type', 'approvable_id']);
            $table->index(['status', 'type']);
            $table->index(['head_user_id', 'status']);
        });

        Schema::create('approval_steps', function (Blueprint $table) {
            $table->id();
            $table->foreignId('approval_request_id')->constrained()->restrictOnDelete();
            $table->unsignedTinyInteger('step_order');
            $table->string('role', 20);
            $table->string('status', 20)->default('pending');
            $table->foreignId('decided_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestamp('decided_at')->nullable();
            $table->text('note')->nullable();
            $table->timestamps();

            $table->unique(['approval_request_id', 'step_order']);
        });

        Schema::create('approval_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('approval_request_id')->constrained()->restrictOnDelete();
            $table->string('action', 20);
            $table->string('role', 20)->nullable();
            $table->foreignId('actor_id')->constrained('users')->restrictOnDelete();
            // Nama saat kejadian, supaya riwayat tidak ikut berubah bila user ganti nama.
            $table->string('actor_name');
            $table->text('note')->nullable();
            $table->timestamp('created_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('approval_logs');
        Schema::dropIfExists('approval_steps');
        Schema::dropIfExists('approval_requests');
        Schema::dropIfExists('request_number_sequences');
    }
};
