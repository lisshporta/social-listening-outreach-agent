<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Jobs\AnalyzePostJob;
use App\Models\Search;
use App\Models\SearchResult;
use App\Services\BlueskySearchService;
use App\Services\PostNormalizer;
use App\Services\SocialPostStorageService;
use App\Models\MessageDraft;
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
        ]);

        $search = Search::create([
            'query' => trim($validated['query']),
            'status' => Search::STATUS_QUEUED,
        ]);

        return $this->fetchPosts($search, 201);
    }

    public function index(): JsonResponse
    {
        $searches = Search::query()
            ->withCount('results')
            ->withCount([
                'results as relevant_results_count' => fn ($query) => $query->where('is_relevant', true),
            ])
            ->latest()
            ->limit(50)
            ->get()
            ->map(fn (Search $search): array => [
                'id' => $search->id,
                'query' => $search->query,
                'status' => $search->status,
                'results_count' => $search->results_count,
                'relevant_results_count' => $search->relevant_results_count,
                'created_at' => $search->created_at?->toISOString(),
            ])
            ->values()
            ->all();

        return response()->json(['searches' => $searches]);
    }

    public function showResults(Search $search): JsonResponse
    {
        return response()->json([
            'search' => $this->searchData($search),
            'results' => $this->resultData($search->results()->get()),
        ]);
    }

    public function updateDraft(Request $request, Search $search, SearchResult $searchResult): JsonResponse
    {
        if ($searchResult->search_id !== $search->id) {
            return response()->json(['message' => 'This post does not belong to the selected search.'], 404);
        }

        $validated = $request->validate([
            'current_message' => ['required', 'string', 'max:280'],
        ]);

        $draft = $searchResult->messageDraft;

        if (! $draft) {
            return response()->json(['message' => 'The reply draft is not ready to edit yet.'], 404);
        }

        if ($draft->status !== MessageDraft::STATUS_PENDING) {
            return response()->json(['message' => 'This reply is no longer editable.'], 409);
        }

        $draft->update(['current_message' => trim($validated['current_message'])]);

        return response()->json(['draft' => $this->draftData($draft->refresh())]);
    }

    private function fetchPosts(Search $search, int $responseStatus): JsonResponse
    {
        $search->update([
            'status' => Search::STATUS_FETCHING,
            'failure_reason' => null,
            'completed_at' => null,
        ]);

        try {
            $posts = $this->blueskySearchService->search($search->query);
            $normalizedPosts = [];
            $skippedPosts = 0;

            foreach ($posts as $post) {
                try {
                    $normalizedPosts[] = $this->postNormalizer->normalize($post);
                } catch (Exception) {
                    $skippedPosts++;
                }
            }

            $results = $this->socialPostStorageService->storeForSearch($search, $normalizedPosts);
            $search->update([
                'status' => Search::STATUS_COMPLETED,
                'fetched_at' => now(),
                'completed_at' => now(),
            ]);

            $queueError = $this->queueAnalysis($results);

            $response = [
                'search' => $this->searchData($search),
                'results' => $this->resultData($results),
                'skipped_posts' => $skippedPosts,
            ];

            if ($queueError !== null && app()->isLocal()) {
                $response['analysis_queue_error'] = $queueError;
            }

            return response()->json($response, $responseStatus);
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
     * @return array{id: int, query: string, status: string, fetched_at: ?string, completed_at: ?string, created_at: ?string}
     */
    private function searchData(Search $search): array
    {
        return [
            'id' => $search->id,
            'query' => $search->query,
            'status' => $search->status,
            'fetched_at' => $search->fetched_at?->toISOString(),
            'completed_at' => $search->completed_at?->toISOString(),
            'created_at' => $search->created_at?->toISOString(),
        ];
    }

    /**
     * @param Collection<int, SearchResult> $results
     * @return list<array{id: int, analysis_status: string, is_relevant: ?bool, relevance_reason: ?string, safety_outcome: ?string, failure_reason: ?string, draft_status: string, draft_failure_reason: ?string, draft: ?array<string, mixed>, post: array<string, mixed>}>
     */
    private function resultData(Collection $results): array
    {
        if ($results->isEmpty()) {
            return [];
        }

        return SearchResult::query()
            ->with(['socialPost', 'messageDraft'])
            ->whereKey($results->pluck('id'))
            ->get()
            ->map(fn (SearchResult $result): array => [
                'id' => $result->id,
                'analysis_status' => $result->analysis_status,
                'is_relevant' => $result->is_relevant,
                'relevance_reason' => $result->relevance_reason,
                'safety_outcome' => $result->safety_outcome,
                'failure_reason' => $result->failure_reason,
                'draft_status' => $result->draft_status,
                'draft_failure_reason' => $result->draft_failure_reason,
                'draft' => $result->messageDraft ? $this->draftData($result->messageDraft) : null,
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

    /**
     * @return array{id: int, original_message: string, current_message: string, status: string, model: string, generated_at: ?string}
     */
    private function draftData(MessageDraft $draft): array
    {
        return [
            'id' => $draft->id,
            'original_message' => $draft->original_message,
            'current_message' => $draft->current_message,
            'status' => $draft->status,
            'model' => $draft->model,
            'generated_at' => $draft->generated_at?->toISOString(),
        ];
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

    /**
     * @param Collection<int, SearchResult> $results
     */
    private function queueAnalysis(Collection $results): ?string
    {
        $queueError = null;

        foreach ($results as $result) {
            if ($result->analysis_status !== SearchResult::ANALYSIS_PENDING) {
                continue;
            }

            try {
                AnalyzePostJob::dispatch($result);
            } catch (Exception $exception) {
                $result->update([
                    'analysis_status' => SearchResult::ANALYSIS_FAILED,
                    'failure_reason' => mb_substr($exception->getMessage(), 0, 4000),
                ]);

                $queueError ??= $exception->getMessage();
            }
        }

        return $queueError;
    }
}
