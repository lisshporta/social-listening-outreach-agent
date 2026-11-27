<?php

namespace App\Models;

use Database\Factories\SearchFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['query', 'status', 'failure_reason', 'fetched_at', 'completed_at', 'load_more_used_at', 'bluesky_cursor'])]
class Search extends Model
{
    public const STATUS_QUEUED = 'queued';

    public const STATUS_FETCHING = 'fetching';

    public const STATUS_ANALYZING = 'analyzing';

    public const STATUS_COMPLETED = 'completed';

    public const STATUS_PARTIAL_FAILED = 'partial_failed';

    public const STATUS_FAILED = 'failed';

    /** @use HasFactory<SearchFactory> */
    use HasFactory;

    /**
     * @return HasMany<SearchResult, $this>
     */
    public function results(): HasMany
    {
        return $this->hasMany(SearchResult::class);
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'fetched_at' => 'datetime',
            'completed_at' => 'datetime',
            'load_more_used_at' => 'datetime',
        ];
    }
}
