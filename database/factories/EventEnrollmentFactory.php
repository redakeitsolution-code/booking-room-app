<?php

namespace Database\Factories;

use App\Models\EventBatch;
use App\Models\EventEnrollment;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<EventEnrollment>
 */
class EventEnrollmentFactory extends Factory
{
    protected $model = EventEnrollment::class;

    public function definition(): array
    {
        return [
            'event_batch_id' => EventBatch::factory(),
            'user_id' => User::factory(),
            'status' => 'confirmed',
        ];
    }
}
