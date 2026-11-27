<?php

namespace App\Jobs;

use App\Models\SearchResult;
use App\Services\DraftGenerationService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Throwable;

class GenerateDraftJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    /** @var list<int> */
    public array $backoff = [10, 30, 60];

    public function __construct(public SearchResult $searchResult) {}

    public function handle(DraftGenerationService $draftGenerationService): void
    {
        $searchResult = $this->searchResult->fresh();

        if (! $searchResult || ! in_array($searchResult->draft_status, [
            SearchResult::DRAFT_QUEUED,
            SearchResult::DRAFT_GENERATING,
        ], true)) {
            return;
        }

        if ($searchResult->analysis_status !== SearchResult::ANALYSIS_COMPLETED
            || ! $searchResult->is_relevant
            || $searchResult->safety_outcome !== SearchResult::SAFETY_ELIGIBLE) {
            $searchResult->update([
                'draft_status' => SearchResult::DRAFT_NOT_REQUESTED,
                'draft_failure_reason' => null,
            ]);

            return;
        }

        $searchResult->update([
            'draft_status' => SearchResult::DRAFT_GENERATING,
            'draft_failure_reason' => null,
        ]);

        $draftGenerationService->generate($searchResult);

        $searchResult->update([
            'draft_status' => SearchResult::DRAFT_COMPLETED,
            'draft_failure_reason' => null,
        ]);
    }

    public function failed(?Throwable $exception): void
    {
        $searchResult = $this->searchResult->fresh();

        if (! $searchResult || $searchResult->draft_status === SearchResult::DRAFT_COMPLETED) {
            return;
        }

        $searchResult->update([
            'draft_status' => SearchResult::DRAFT_FAILED,
            'draft_failure_reason' => mb_substr($exception?->getMessage() ?? 'Reply generation failed.', 0, 4000),
        ]);
    }
}
