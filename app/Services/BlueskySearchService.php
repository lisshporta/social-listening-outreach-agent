<?php

namespace App\Services;

use Exception;
use Illuminate\Support\Facades\Http;

class BlueskySearchService
{
    /**
     * Fetch up to ten public Bluesky posts for a query.
     *
     * @return list<array<string, mixed>>
     *
     * @throws Exception
     */
    public function search(string $query): array
    {
        $query = trim($query);

        if ($query === '' || mb_strlen($query) > 255) {
            throw new Exception('The search query must be between 1 and 255 characters.');
        }

        $parameters = [
            'q' => $query,
            'limit' => 10,
        ];

        try {
            $response = Http::baseUrl(rtrim((string) config('services.bluesky.api_url'), '/'))
                ->acceptJson()
                ->connectTimeout((int) config('services.bluesky.connect_timeout', 3))
                ->timeout((int) config('services.bluesky.timeout', 10))
                ->get('/xrpc/app.bsky.feed.searchPosts', $parameters)
                ->throw();
        } catch (Exception $exception) {
            throw new Exception($exception->getMessage(), 0, $exception);
        }

        $payload = $response->json();
        $posts = is_array($payload) ? ($payload['posts'] ?? null) : null;

        if (! is_array($posts) || ! array_is_list($posts) || count(array_filter($posts, 'is_array')) !== count($posts)) {
            throw new Exception('Bluesky returned an invalid search response.');
        }

        return array_slice(array_values($posts), 0, 10);
    }
}
