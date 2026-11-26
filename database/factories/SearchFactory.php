<?php

namespace Database\Factories;

use App\Models\Search;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Search>
 */
class SearchFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'query' => fake()->words(2, true),
            'status' => Search::STATUS_QUEUED,
            'failure_reason' => null,
            'fetched_at' => null,
            'completed_at' => null,
        ];
    }
}
