<?php

namespace App\Providers;

use App\Models\Booking;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Nama pendek di approval_requests.approvable_type, supaya data tidak terikat nama class.
        Relation::morphMap(['booking' => Booking::class]);

        if ($this->app->isProduction()) {
            DB::prohibitDestructiveCommands();
        }
    }
}
