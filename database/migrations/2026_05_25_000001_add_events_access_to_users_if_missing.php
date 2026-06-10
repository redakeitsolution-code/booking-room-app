<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('users', 'events_access')) {
            Schema::table('users', function (Blueprint $table) {
                $table->enum('events_access', ['none', 'view', 'participate', 'manage'])
                    ->default('participate')
                    ->after('role');
            });

            DB::table('users')->where('role', 'admin')->update(['events_access' => 'manage']);
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('users', 'events_access')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('events_access');
            });
        }
    }
};
