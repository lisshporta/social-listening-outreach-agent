<?php

namespace App\Services;

use Exception;
use Illuminate\Support\Facades\Http;

class ClaudeService
{
    /**
     * Send a prompt to Claude and return its schema-constrained JSON response.
     *
     * @param array<string, mixed> $jsonSchema
     * @return array<string, mixed>
     *
     * @throws Exception
     */
    public function requestJson(string $systemPrompt, string $userPrompt, array $jsonSchema): array
    {
        $apiKey = (string) config('services.anthropic.api_key', '');

        if ($apiKey === '') {
            throw new Exception('The Claude API key is not configured.');
        }

        if ($jsonSchema === []) {
            throw new Exception('A JSON schema is required for Claude responses.');
        }

        try {
            $response = Http::baseUrl(rtrim((string) config('services.anthropic.api_url'), '/'))
                ->withHeaders([
                    'x-api-key' => $apiKey,
                    'anthropic-version' => '2023-06-01',
                ])
                ->acceptJson()
                ->asJson()
                ->timeout((int) config('services.anthropic.timeout', 30))
                ->post('/v1/messages', [
                    'model' => config('services.anthropic.model', 'claude-haiku-5-5'),
                    'max_tokens' => (int) config('services.anthropic.max_tokens', 1024),
                    'system' => $systemPrompt,
                    'messages' => [
                        ['role' => 'user', 'content' => $userPrompt],
                    ],
                    'output_config' => [
                        'format' => [
                            'type' => 'json_schema',
                            'schema' => $jsonSchema,
                        ],
                    ],
                ])
                ->throw();
        } catch (Exception $exception) {
            throw new Exception('Unable to get a response from Claude: '.$exception->getMessage(), 0, $exception);
        }

        $payload = $response->json();
        $content = is_array($payload) && is_array($payload['content'] ?? null)
            ? $payload['content']
            : [];
        $text = collect($content)
            ->filter(fn ($block) => is_array($block) && ($block['type'] ?? null) === 'text' && is_string($block['text'] ?? null))
            ->pluck('text')
            ->implode('');

        if ($text === '') {
            $contentTypes = collect($content)
                ->filter(fn ($block) => is_array($block))
                ->pluck('type')
                ->filter(fn ($type) => is_string($type))
                ->unique()
                ->implode(', ');
            $stopReason = is_array($payload) && is_string($payload['stop_reason'] ?? null)
                ? $payload['stop_reason']
                : 'unknown';

            throw new Exception(sprintf(
                'Claude returned no text (HTTP %d, stop_reason: %s, content blocks: %s).',
                $response->status(),
                $stopReason,
                $contentTypes !== '' ? $contentTypes : 'none',
            ));
        }

        try {
            $data = json_decode($text, true, 512, JSON_THROW_ON_ERROR);
        } catch (Exception $exception) {
            throw new Exception('Claude returned invalid JSON: '.$exception->getMessage(), 0, $exception);
        }

        if (! is_array($data) || array_is_list($data)) {
            throw new Exception('Claude returned JSON in an unexpected format.');
        }

        return $data;
    }
}
