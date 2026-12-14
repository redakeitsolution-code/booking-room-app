<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Master departemen, dipakai oleh form booking ruangan dan modul voucher.
     *
     * Data awal diisi di sini (bukan hanya di seeder) supaya server production
     * yang hanya menjalankan `migrate --force` tetap punya daftar departemen.
     */
    public function up(): void
    {
        if (! Schema::hasTable('departments')) {
            Schema::create('departments', function (Blueprint $table) {
                $table->id();
                $table->string('code', 20)->unique();
                $table->string('name')->unique();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (DB::table('departments')->count() === 0) {
            $now = now();

            DB::table('departments')->insert(array_map(
                fn (array $dept) => [...$dept, 'is_active' => true, 'created_at' => $now, 'updated_at' => $now],
                [
                    ['code' => 'SED', 'name' => 'Strategic Funding Ecosystem Department'],
                    ['code' => 'FPD', 'name' => 'Retail Funding Product Development Department'],
                    ['code' => 'PPC', 'name' => 'Partnership, Program, & Campaign Department'],
                    ['code' => 'FGP', 'name' => 'Funding Strategy & Performance Department'],
                    ['code' => 'BCS', 'name' => 'Business Cluster & Sales Development Department'],
                ],
            ));
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('departments');
    }
};
