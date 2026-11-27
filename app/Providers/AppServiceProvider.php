<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('searches', function (Request $request): array {
            $ipHash = hash_hmac('sha256', $request->ip() ?? 'unknown', (string) config('app.key'));

            return [
                Limit::perMinute(5)
                    ->by('searches-per-minute:'.$ipHash)
                    ->response(fn (Request $request, array $headers) => response()->json([
                        'message' => 'You can start up to 5 searches per minute from this IP address.',
                    ], 429, $headers)),
                Limit::perDay(30)
                    ->by('searches-per-day:'.$ipHash)
                    ->response(fn (Request $request, array $headers) => response()->json([
                        'message' => 'You have reached the limit of 30 searches per day from this IP address.',
                    ], 429, $headers)),
                Limit::perDay(50)
                    ->by('searches-per-day:global')
                    ->response(fn (Request $request, array $headers) => response()->json([
                        'message' => 'The application has reached its daily search limit. Please try again tomorrow.',
                    ], 429, $headers)),
            ];
        });
    }
}
