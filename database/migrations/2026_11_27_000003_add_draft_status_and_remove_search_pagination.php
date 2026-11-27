<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('searches', function (Blueprint $table) {
            $table->dropColumn(['load_more_used_at', 'bluesky_cursor']);
        });

        Schema::table('search_results', function (Blueprint $table) {
            $table->string('draft_status', 32)->default('not_requested');
            $table->text('draft_failure_reason')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('search_results', function (Blueprint $table) {
            $table->dropColumn(['draft_status', 'draft_failure_reason']);
        });

        Schema::table('searches', function (Blueprint $table) {
            $table->timestamp('load_more_used_at')->nullable();
            $table->text('bluesky_cursor')->nullable();
        });
    }
};
