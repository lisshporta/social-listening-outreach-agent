<?php

namespace App\Services;

use Exception;
use Illuminate\Support\Facades\Http;

class BlueskySearchService
{
    /**
     * Fetch one page of public Bluesky posts for a query.
     *
     * @return array{posts: list<array<string, mixed>>, cursor: ?string}
     *
     * @throws Exception
     */
    public function searchPage(string $query, ?string $cursor = null, ?int $limit = null): array
    {
        $query = trim($query);
        $cursor = $cursor !== null && trim($cursor) !== '' ? $cursor : null;

        $limit ??= (int) config('services.bluesky.default_limit', 25);

        if ($query === '' || mb_strlen($query) > 255) {
            throw new Exception('The search query must be between 1 and 255 characters.');
        }

        if (($cursor !== null && mb_strlen($cursor) > 4096) || $limit < 1 || $limit > 100) {
            throw new Exception('The cursor or page size is invalid.');
        }

        $parameters = [
            'q' => $query,
            'limit' => $limit,
        ];

        if ($cursor !== null) {
            $parameters['cursor'] = $cursor;
        }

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
        $nextCursor = is_array($payload) ? ($payload['cursor'] ?? null) : null;

        if (! is_array($posts) || ! array_is_list($posts) || count(array_filter($posts, 'is_array')) !== count($posts)) {
            throw new Exception('Bluesky returned an invalid search response.');
        }

        if ($nextCursor !== null && ! is_string($nextCursor)) {
            throw new Exception('Bluesky returned an invalid pagination cursor.');
        }

        return [
            'posts' => array_values($posts),
            'cursor' => $nextCursor,
        ];
    }
}
