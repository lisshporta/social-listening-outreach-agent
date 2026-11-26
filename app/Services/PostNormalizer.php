<?php

namespace App\Services;

use App\Models\SocialPost;
use Exception;

class PostNormalizer
{
    /**
     * Convert one Bluesky search result into the application's post format.
     *
     * @param array<string, mixed> $post
     * @return array{
     *     platform: string,
     *     external_post_id: string,
     *     author_handle: string,
     *     author_name: ?string,
     *     content: string,
     *     original_url: string,
     *     published_at: string
     * }
     *
     * @throws Exception
     */
    public function normalize(array $post): array
    {
        $author = $post['author'] ?? null;
        $record = $post['record'] ?? null;

        if (! is_array($author) || ! is_array($record)) {
            throw new Exception('Bluesky post is missing author or record data.');
        }

        $uri = $post['uri'] ?? null;
        $authorHandle = $author['handle'] ?? null;
        $content = $record['text'] ?? null;
        $publishedAt = $record['createdAt'] ?? null;
        $postKey = is_string($uri) ? $this->postKeyFromUri($uri) : null;
        $publishedAtTimestamp = is_string($publishedAt) ? strtotime($publishedAt) : false;

        if (
            ! is_string($uri)
            || $postKey === null
            || ! is_string($authorHandle)
            || trim($authorHandle) === ''
            || ! is_string($content)
            || trim($content) === ''
            || $publishedAtTimestamp === false
        ) {
            throw new Exception('Bluesky post is missing required fields.');
        }

        $authorName = $author['displayName'] ?? null;

        return [
            'platform' => SocialPost::PLATFORM_BLUESKY,
            'external_post_id' => $uri,
            'author_handle' => $authorHandle,
            'author_name' => is_string($authorName) && trim($authorName) !== '' ? $authorName : null,
            'content' => $content,
            'original_url' => sprintf(
                'https://bsky.app/profile/%s/post/%s',
                rawurlencode($authorHandle),
                rawurlencode($postKey),
            ),
            'published_at' => gmdate('Y-m-d\TH:i:s\Z', $publishedAtTimestamp),
        ];
    }

    private function postKeyFromUri(string $uri): ?string
    {
        $segments = explode('/', $uri);

        if (
            count($segments) !== 5
            || $segments[0] !== 'at:'
            || $segments[1] !== ''
            || $segments[3] !== 'app.bsky.feed.post'
            || $segments[4] === ''
        ) {
            return null;
        }

        return $segments[4];
    }
}
