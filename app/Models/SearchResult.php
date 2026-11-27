<?php

namespace App\Models;

use Database\Factories\SearchResultFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['search_id', 'social_post_id', 'analysis_status', 'is_relevant', 'relevance_reason', 'safety_outcome', 'failure_reason', 'analyzed_at', 'draft_status', 'draft_failure_reason'])]
class SearchResult extends Model
{
    public const ANALYSIS_PENDING = 'pending';

    public const ANALYSIS_ANALYZING = 'analyzing';

    public const ANALYSIS_COMPLETED = 'completed';

    public const ANALYSIS_FAILED = 'failed';

    public const ANALYSIS_SKIPPED = 'skipped';

    public const DRAFT_NOT_REQUESTED = 'not_requested';

    public const DRAFT_QUEUED = 'queued';

    public const DRAFT_GENERATING = 'generating';

    public const DRAFT_COMPLETED = 'completed';

    public const DRAFT_FAILED = 'failed';

    public const SAFETY_ELIGIBLE = 'eligible';

    public const SAFETY_NOT_RELEVANT = 'not_relevant';

    public const SAFETY_SENSITIVE_EVENT = 'sensitive_event';

    public const SAFETY_INSUFFICIENT_CONTEXT = 'insufficient_context';

    /** @use HasFactory<SearchResultFactory> */
    use HasFactory;

    /** @return BelongsTo<Search, $this> */
    public function search(): BelongsTo
    {
        return $this->belongsTo(Search::class);
    }

    /** @return BelongsTo<SocialPost, $this> */
    public function socialPost(): BelongsTo
    {
        return $this->belongsTo(SocialPost::class);
    }

    /** @return HasOne<MessageDraft, $this> */
    public function messageDraft(): HasOne
    {
        return $this->hasOne(MessageDraft::class);
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'is_relevant' => 'boolean',
            'analyzed_at' => 'datetime',
        ];
    }
}
