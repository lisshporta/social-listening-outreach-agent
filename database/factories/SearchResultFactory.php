<?php

namespace Database\Factories;

use App\Models\Search;
use App\Models\SearchResult;
use App\Models\SocialPost;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<SearchResult>
 */
class SearchResultFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'search_id' => Search::factory(),
            'social_post_id' => SocialPost::factory(),
            'analysis_status' => SearchResult::ANALYSIS_PENDING,
            'is_relevant' => null,
            'relevance_reason' => null,
            'safety_outcome' => null,
            'failure_reason' => null,
            'analyzed_at' => null,
        ];
    }
}
