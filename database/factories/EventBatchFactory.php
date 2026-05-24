<?php

namespace Database\Factories;

use App\Models\Event;
use App\Models\EventBatch;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<EventBatch>
 */
class EventBatchFactory extends Factory
{
    protected $model = EventBatch::class;

    public function definition(): array
    {
        $date = fake()->dateTimeBetween('+1 week', '+2 months');

        return [
            'event_id' => Event::factory(),
            'name' => 'Kelas '.chr(random_int(65, 90)),
            'specialty' => fake()->optional()->jobTitle(),
            'session_date' => $date->format('Y-m-d'),
            'start_time' => '07:30:00',
            'end_time' => '11:20:00',
            'sessions_count' => 4,
            'material' => fake()->optional()->sentence(),
            'max_participants' => 10,
            'allow_cross_batch_duplicate' => false,
            'allow_cross_event_enrollment' => false,
        ];
    }

    public function unlimited(): static
    {
        return $this->state(fn (array $attributes) => [
            'max_participants' => null,
        ]);
    }

    public function allowsCrossBatch(): static
    {
        return $this->state(fn (array $attributes) => [
            'allow_cross_batch_duplicate' => true,
        ]);
    }

    public function allowsCrossEvent(): static
    {
        return $this->state(fn (array $attributes) => [
            'allow_cross_event_enrollment' => true,
        ]);
    }
}
