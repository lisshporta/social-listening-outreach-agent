<?php

namespace App\Jobs;

use App\Models\SearchResult;
use App\Services\PostAnalysisService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Throwable;

class AnalyzePostJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 1;

    public function __construct(public SearchResult $searchResult) {}

    public function handle(PostAnalysisService $postAnalysisService): void
    {
        $searchResult = $this->searchResult->fresh();

        if (! $searchResult || $searchResult->analysis_status !== SearchResult::ANALYSIS_PENDING) {
            return;
        }

        $postAnalysisService->analyze(
            $searchResult->search,
            collect([$searchResult]),
        );

        $searchResult = $searchResult->fresh();

        if (! $searchResult
            || $searchResult->analysis_status !== SearchResult::ANALYSIS_COMPLETED
            || ! $searchResult->is_relevant
            || $searchResult->safety_outcome !== SearchResult::SAFETY_ELIGIBLE) {
            return;
        }

        try {
            GenerateDraftJob::dispatch($searchResult);
        } catch (Throwable $exception) {
            $searchResult->update([
                'draft_status' => SearchResult::DRAFT_FAILED,
                'draft_failure_reason' => mb_substr($exception->getMessage(), 0, 4000),
            ]);
        }
    }

    public function failed(?Throwable $exception): void
    {
        $searchResult = $this->searchResult->fresh();

        if (! $searchResult || in_array($searchResult->analysis_status, [
            SearchResult::ANALYSIS_COMPLETED,
            SearchResult::ANALYSIS_FAILED,
        ], true)) {
            return;
        }

        $searchResult->update([
            'analysis_status' => SearchResult::ANALYSIS_FAILED,
            'failure_reason' => mb_substr($exception?->getMessage() ?? 'Post analysis failed.', 0, 4000),
        ]);
    }
}
