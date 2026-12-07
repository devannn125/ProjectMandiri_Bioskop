<?php

namespace App\Providers;

use App\Services\Payments\PaymentGateway;
use App\Services\Payments\SimulatorGateway;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use InvalidArgumentException;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // Pilih implementasi payment gateway berdasarkan PAYMENT_DRIVER di .env
        $this->app->bind(PaymentGateway::class, fn () => match (config('services.payment.driver')) {
            'simulator' => new SimulatorGateway,
            default => throw new InvalidArgumentException('PAYMENT_DRIVER tidak dikenal: '.config('services.payment.driver')),
        });
    }

    public function boot(): void
    {
        // Link reset password mengarah ke halaman React
        ResetPassword::createUrlUsing(fn ($user, string $token) => rtrim(config('app.frontend_url'), '/')
            .'/reset-password?token='.$token.'&email='.urlencode($user->email));

        // Maksimal 5 percobaan login per menit per email + IP
        RateLimiter::for('login', fn (Request $request) => Limit::perMinute(5)
            ->by(strtolower((string) $request->input('email')).'|'.$request->ip())
            ->response(fn () => response()->json([
                'message' => 'Terlalu banyak percobaan login. Coba lagi dalam 1 menit.',
            ], 429)));

        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(120)->by($request->user()?->id ?: $request->ip()));
    }
}
