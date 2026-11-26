<?php

namespace App\Models;

use Database\Factories\SocialPostFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['platform', 'external_post_id', 'author_handle', 'author_name', 'content', 'original_url', 'published_at'])]
class SocialPost extends Model
{
    public const PLATFORM_BLUESKY = 'bluesky';

    /** @use HasFactory<SocialPostFactory> */
    use HasFactory;

    /**
     * @return HasMany<SearchResult, $this>
     */
    public function searchResults(): HasMany
    {
        return $this->hasMany(SearchResult::class);
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'published_at' => 'datetime',
        ];
    }
}
