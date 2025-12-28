<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->string('booker_name')->nullable()->after('user_id');
            $table->string('department')->nullable()->after('booker_name');
            $table->integer('participants_count')->nullable()->after('room_id');
            $table->text('participants_list')->nullable()->after('participants');
            $table->text('remarks')->nullable()->after('purpose');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropColumn(['booker_name', 'department', 'participants_count', 'participants_list', 'remarks']);
        });
    }
};
