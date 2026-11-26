<?php

namespace Database\Factories;

use App\Models\MessageDraft;
use App\Models\MessageReview;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MessageReview>
 */
class MessageReviewFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'message_draft_id' => MessageDraft::factory(),
            'reviewer_id' => null,
            'action' => MessageReview::ACTION_APPROVED,
            'message_snapshot' => fake()->sentence(),
            'reviewed_at' => now(),
        ];
    }
}
