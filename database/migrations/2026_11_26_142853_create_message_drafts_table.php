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
        Schema::create('message_drafts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('search_result_id')->unique()->constrained()->cascadeOnDelete();
            $table->text('original_message');
            $table->text('current_message');
            $table->string('status', 32)->default('pending');
            $table->string('model', 255);
            $table->timestamp('generated_at');
            $table->timestamps();

            $table->index(['status', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('message_drafts');
    }
};
