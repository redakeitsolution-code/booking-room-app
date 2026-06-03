<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('event_batches') && ! Schema::hasColumn('event_batches', 'allow_cross_event_enrollment')) {
            Schema::table('event_batches', function (Blueprint $table) {
                $table->boolean('allow_cross_event_enrollment')->default(false)->after('allow_cross_batch_duplicate');
            });
        }

        if (Schema::hasColumn('events', 'allow_cross_event_enrollment')) {
            $eventIds = DB::table('events')
                ->where('allow_cross_event_enrollment', true)
                ->pluck('id');

            if ($eventIds->isNotEmpty()) {
                DB::table('event_batches')
                    ->whereIn('event_id', $eventIds)
                    ->update(['allow_cross_event_enrollment' => true]);
            }
        }

        if (Schema::hasColumn('events', 'status')) {
            DB::table('events')
                ->where('status', 'draft')
                ->whereNull('publish_start_at')
                ->update(['publish_start_at' => now()->addYear()]);

            DB::table('events')
                ->where('status', 'closed')
                ->whereNull('publish_end_at')
                ->update(['publish_end_at' => now()]);
        }

        if (Schema::hasTable('events')) {
            Schema::table('events', function (Blueprint $table) {
                if (Schema::hasColumn('events', 'allow_cross_event_enrollment')) {
                    $table->dropColumn('allow_cross_event_enrollment');
                }
                if (Schema::hasColumn('events', 'status')) {
                    $table->dropColumn('status');
                }
            });
        }
    }

    public function down(): void
    {
        Schema::table('events', function (Blueprint $table) {
            $table->enum('status', ['draft', 'published', 'closed'])->default('draft')->after('description');
            $table->boolean('allow_cross_event_enrollment')->default(false)->after('status');
        });

        if (Schema::hasColumn('event_batches', 'allow_cross_event_enrollment')) {
            Schema::table('event_batches', function (Blueprint $table) {
                $table->dropColumn('allow_cross_event_enrollment');
            });
        }
    }
};
