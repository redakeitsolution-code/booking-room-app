<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('events')) {
            Schema::create('events', function (Blueprint $table) {
                $table->id();
                $table->string('title');
                $table->text('description')->nullable();
                $table->enum('status', ['draft', 'published', 'closed'])->default('draft');
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('event_batches')) {
            Schema::create('event_batches', function (Blueprint $table) {
                $table->id();
                $table->foreignId('event_id')->constrained('events')->cascadeOnDelete();
                $table->string('name');
                $table->string('specialty')->nullable();
                $table->date('session_date');
                $table->time('start_time');
                $table->time('end_time');
                $table->unsignedTinyInteger('sessions_count')->default(1);
                $table->text('material')->nullable();
                $table->unsignedInteger('max_participants')->nullable();
                $table->boolean('allow_cross_batch_duplicate')->default(false);
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('event_enrollments')) {
            Schema::create('event_enrollments', function (Blueprint $table) {
                $table->id();
                $table->foreignId('event_batch_id')->constrained('event_batches')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->enum('status', ['confirmed', 'waitlisted', 'cancelled'])->default('confirmed');
                $table->timestamps();

                $table->unique(['event_batch_id', 'user_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('event_enrollments');
        Schema::dropIfExists('event_batches');
        Schema::dropIfExists('events');
    }
};
