<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('event_classifications', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('events', function (Blueprint $table) {
            $table->foreignId('event_classification_id')
                ->nullable()
                ->after('description')
                ->constrained('event_classifications')
                ->nullOnDelete();
            $table->boolean('allow_cross_event_enrollment')->default(false)->after('status');
            $table->dateTime('publish_start_at')->nullable()->after('allow_cross_event_enrollment');
            $table->dateTime('publish_end_at')->nullable()->after('publish_start_at');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->enum('events_access', ['none', 'view', 'participate', 'manage'])
                ->default('participate')
                ->after('role');
        });

        DB::table('users')->where('role', 'admin')->update(['events_access' => 'manage']);

        DB::table('event_classifications')->insert([
            [
                'name' => 'Pelatihan',
                'description' => 'Program pelatihan internal',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Seminar',
                'description' => 'Seminar dan workshop',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Sertifikasi',
                'description' => 'Program sertifikasi',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('events_access');
        });

        Schema::table('events', function (Blueprint $table) {
            $table->dropConstrainedForeignId('event_classification_id');
            $table->dropColumn(['allow_cross_event_enrollment', 'publish_start_at', 'publish_end_at']);
        });

        Schema::dropIfExists('event_classifications');
    }
};
