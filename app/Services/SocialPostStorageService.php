<?php

namespace App\Services;

use App\Models\Search;
use App\Models\SearchResult;
use App\Models\SocialPost;
use Exception;
use Illuminate\Support\Collection;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class SocialPostStorageService
{
    /**
     * Save normalized posts once and associate them with a search.
     *
     * Existing post and search-result records are reused, making repeated
     * processing safe. The returned results include existing associations
     * so a caller can resume any analysis that is still pending.
     *
     * @param list<array{
     *     platform: string,
     *     external_post_id: string,
     *     author_handle: string,
     *     author_name: ?string,
     *     content: string,
     *     original_url: string,
     *     published_at: string
     * }> $normalizedPosts
     * @return Collection<int, SearchResult>
     *
     * @throws Exception
     */
    public function storeForSearch(Search $search, array $normalizedPosts): Collection
    {
        if (! $search->exists || $search->getKey() === null) {
            throw new Exception('Save the search before storing its posts.');
        }

        return DB::transaction(function () use ($search, $normalizedPosts): Collection {
            $results = [];

            foreach ($normalizedPosts as $normalizedPost) {
                $socialPost = SocialPost::firstOrCreate(
                    [
                        'platform' => $normalizedPost['platform'],
                        'external_post_id' => $normalizedPost['external_post_id'],
                    ],
                    Arr::only($normalizedPost, [
                        'author_handle',
                        'author_name',
                        'content',
                        'original_url',
                        'published_at',
                    ]),
                );

                $searchResult = $search->results()->firstOrCreate(
                    ['social_post_id' => $socialPost->getKey()],
                    ['analysis_status' => SearchResult::ANALYSIS_PENDING],
                );

                $results[$searchResult->getKey()] = $searchResult;
            }

            return collect(array_values($results));
        });
    }
}
