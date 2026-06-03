<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('event_classifications')) {
            Schema::create('event_classifications', function (Blueprint $table) {
                $table->id();
                $table->string('name');
                $table->text('description')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (Schema::hasTable('events')) {
            if (! Schema::hasColumn('events', 'event_classification_id')) {
                Schema::table('events', function (Blueprint $table) {
                    $table->foreignId('event_classification_id')
                        ->nullable()
                        ->constrained('event_classifications')
                        ->nullOnDelete();
                });
            }

            if (! Schema::hasColumn('events', 'allow_cross_event_enrollment')) {
                Schema::table('events', function (Blueprint $table) {
                    $table->boolean('allow_cross_event_enrollment')->default(false);
                });
            }

            if (! Schema::hasColumn('events', 'publish_start_at')) {
                Schema::table('events', function (Blueprint $table) {
                    $table->dateTime('publish_start_at')->nullable();
                });
            }

            if (! Schema::hasColumn('events', 'publish_end_at')) {
                Schema::table('events', function (Blueprint $table) {
                    $table->dateTime('publish_end_at')->nullable();
                });
            }
        }

        if (! Schema::hasColumn('users', 'events_access')) {
            Schema::table('users', function (Blueprint $table) {
                $table->enum('events_access', ['none', 'view', 'participate', 'manage'])
                    ->default('participate')
                    ->after('role');
            });

            DB::table('users')->where('role', 'admin')->update(['events_access' => 'manage']);
        }

        if (Schema::hasTable('event_classifications') && DB::table('event_classifications')->count() === 0) {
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
    }

    public function down(): void
    {
        if (Schema::hasColumn('users', 'events_access')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('events_access');
            });
        }

        if (Schema::hasTable('events')) {
            Schema::table('events', function (Blueprint $table) {
                if (Schema::hasColumn('events', 'event_classification_id')) {
                    $table->dropConstrainedForeignId('event_classification_id');
                }
                $columns = array_filter([
                    Schema::hasColumn('events', 'allow_cross_event_enrollment') ? 'allow_cross_event_enrollment' : null,
                    Schema::hasColumn('events', 'publish_start_at') ? 'publish_start_at' : null,
                    Schema::hasColumn('events', 'publish_end_at') ? 'publish_end_at' : null,
                ]);
                if ($columns !== []) {
                    $table->dropColumn($columns);
                }
            });
        }

        Schema::dropIfExists('event_classifications');
    }
};
