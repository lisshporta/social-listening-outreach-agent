<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Search;
use App\Models\SearchResult;
use App\Services\BlueskySearchService;
use App\Services\PostNormalizer;
use App\Services\SocialPostStorageService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

class SearchController extends Controller
{
    public function __construct(
        private readonly BlueskySearchService $blueskySearchService,
        private readonly PostNormalizer $postNormalizer,
        private readonly SocialPostStorageService $socialPostStorageService,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'query' => ['required', 'string', 'max:255'],
            'limit' => ['sometimes', 'integer', 'between:1,100'],
        ]);

        $search = Search::create([
            'query' => trim($validated['query']),
            'status' => Search::STATUS_QUEUED,
        ]);

        return $this->fetchPage(
            $search,
            cursor: null,
            limit: $validated['limit'] ?? null,
            responseStatus: 201,
        );
    }

    public function storeNextPage(Request $request, Search $search): JsonResponse
    {
        $validated = $request->validate([
            'cursor' => ['required', 'string', 'max:4096'],
            'limit' => ['sometimes', 'integer', 'between:1,100'],
        ]);

        if ($search->status !== Search::STATUS_FETCHING) {
            return response()->json([
                'message' => 'This search has no more pages to fetch.',
                'search' => $this->searchData($search),
            ], 409);
        }

        return $this->fetchPage(
            $search,
            cursor: $validated['cursor'],
            limit: $validated['limit'] ?? null,
            responseStatus: 200,
        );
    }

    private function fetchPage(Search $search, ?string $cursor, ?int $limit, int $responseStatus): JsonResponse
    {
        $search->update([
            'status' => Search::STATUS_FETCHING,
            'failure_reason' => null,
            'completed_at' => null,
        ]);

        try {
            $page = $this->blueskySearchService->searchPage($search->query, $cursor, $limit);
            $normalizedPosts = [];
            $skippedPosts = 0;

            foreach ($page['posts'] as $post) {
                try {
                    $normalizedPosts[] = $this->postNormalizer->normalize($post);
                } catch (Exception) {
                    $skippedPosts++;
                }
            }

            $results = $this->socialPostStorageService->storeForSearch($search, $normalizedPosts);
            $isComplete = $page['cursor'] === null;

            $search->update([
                'status' => $isComplete ? Search::STATUS_COMPLETED : Search::STATUS_FETCHING,
                'fetched_at' => now(),
                'completed_at' => $isComplete ? now() : null,
            ]);

            return response()->json([
                'search' => $this->searchData($search),
                'results' => $this->resultData($results),
                'next_cursor' => $page['cursor'],
                'skipped_posts' => $skippedPosts,
            ], $responseStatus);
        } catch (Exception $exception) {
            $this->markSearchFailed($search);

            $response = [
                'message' => 'Unable to fetch public posts from Bluesky.',
                'search' => $this->searchData($search),
            ];

            if (app()->isLocal()) {
                $response['debug_message'] = $exception->getMessage();
                $response['debug_cause'] = $exception->getPrevious()?->getMessage();
            }

            return response()->json($response, 502);
        }
    }

    /**
     * @return array{id: int, query: string, status: string, fetched_at: ?string, completed_at: ?string}
     */
    private function searchData(Search $search): array
    {
        return [
            'id' => $search->id,
            'query' => $search->query,
            'status' => $search->status,
            'fetched_at' => $search->fetched_at?->toISOString(),
            'completed_at' => $search->completed_at?->toISOString(),
        ];
    }

    /**
     * @param Collection<int, SearchResult> $results
     * @return list<array{id: int, analysis_status: string, post: array<string, mixed>}>
     */
    private function resultData(Collection $results): array
    {
        if ($results->isEmpty()) {
            return [];
        }

        return SearchResult::query()
            ->with('socialPost')
            ->whereKey($results->pluck('id'))
            ->get()
            ->map(fn (SearchResult $result): array => [
                'id' => $result->id,
                'analysis_status' => $result->analysis_status,
                'post' => [
                    'platform' => $result->socialPost->platform,
                    'author_handle' => $result->socialPost->author_handle,
                    'author_name' => $result->socialPost->author_name,
                    'content' => $result->socialPost->content,
                    'original_url' => $result->socialPost->original_url,
                    'published_at' => $result->socialPost->published_at?->toISOString(),
                ],
            ])
            ->values()
            ->all();
    }

    private function markSearchFailed(Search $search): void
    {
        $search->update([
            'status' => $search->results()->exists()
                ? Search::STATUS_PARTIAL_FAILED
                : Search::STATUS_FAILED,
            'failure_reason' => 'Bluesky search failed.',
            'completed_at' => now(),
        ]);
    }
}
