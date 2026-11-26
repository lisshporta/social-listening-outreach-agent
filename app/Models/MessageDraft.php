<?php

namespace App\Models;

use Database\Factories\MessageDraftFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['search_result_id', 'original_message', 'current_message', 'status', 'model', 'generated_at'])]
class MessageDraft extends Model
{
    public const STATUS_PENDING = 'pending';

    public const STATUS_APPROVED = 'approved';

    public const STATUS_REJECTED = 'rejected';

    /** @use HasFactory<MessageDraftFactory> */
    use HasFactory;

    /** @return BelongsTo<SearchResult, $this> */
    public function searchResult(): BelongsTo
    {
        return $this->belongsTo(SearchResult::class);
    }

    /**
     * @return HasMany<MessageReview, $this>
     */
    public function reviews(): HasMany
    {
        return $this->hasMany(MessageReview::class);
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'generated_at' => 'datetime',
        ];
    }
}
