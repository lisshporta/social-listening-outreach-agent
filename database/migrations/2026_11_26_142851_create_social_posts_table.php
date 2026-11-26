<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('social_posts', function (Blueprint $table) {
            $table->id();
            $table->string('platform', 32);
            $table->string('external_post_id', 512);
            $table->string('author_handle', 255);
            $table->string('author_name', 255)->nullable();
            $table->text('content');
            $table->text('original_url');
            $table->timestamp('published_at')->nullable();
            $table->timestamps();

            $table->unique(['platform', 'external_post_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('social_posts');
    }
};
