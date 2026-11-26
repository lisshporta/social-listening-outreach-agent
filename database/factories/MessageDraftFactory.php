<?php

namespace Database\Factories;

use App\Models\MessageDraft;
use App\Models\SearchResult;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MessageDraft>
 */
class MessageDraftFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $message = fake()->sentence();

        return [
            'search_result_id' => SearchResult::factory(),
            'original_message' => $message,
            'current_message' => $message,
            'status' => MessageDraft::STATUS_PENDING,
            'model' => 'claude-model-example',
            'generated_at' => now(),
        ];
    }
}
