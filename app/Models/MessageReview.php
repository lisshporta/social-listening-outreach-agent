<?php

namespace App\Models;

use Database\Factories\MessageReviewFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['message_draft_id', 'reviewer_id', 'action', 'message_snapshot', 'reviewed_at'])]
class MessageReview extends Model
{
    public const ACTION_APPROVED = 'approved';

    public const ACTION_REJECTED = 'rejected';

    /** @use HasFactory<MessageReviewFactory> */
    use HasFactory;

    /** @return BelongsTo<MessageDraft, $this> */
    public function messageDraft(): BelongsTo
    {
        return $this->belongsTo(MessageDraft::class);
    }

    /** @return BelongsTo<User, $this> */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'reviewed_at' => 'datetime',
        ];
    }
}
