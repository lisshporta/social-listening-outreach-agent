<?php

namespace Database\Factories;

use App\Models\SocialPost;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<SocialPost>
 */
class SocialPostFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $authorHandle = fake()->unique()->userName().'.bsky.social';
        $postId = fake()->uuid();

        return [
            'platform' => SocialPost::PLATFORM_BLUESKY,
            'external_post_id' => 'at://did:plc:'.fake()->uuid().'/app.bsky.feed.post/'.$postId,
            'author_handle' => $authorHandle,
            'author_name' => fake()->name(),
            'content' => fake()->sentences(2, true),
            'original_url' => 'https://bsky.app/profile/'.$authorHandle.'/post/'.$postId,
            'published_at' => fake()->dateTimeBetween('-1 month', 'now'),
        ];
    }
}
