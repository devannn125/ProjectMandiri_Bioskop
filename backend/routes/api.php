<?php

use App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\FilmController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\ScheduleController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Publik
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:login');
    Route::post('forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:5,1');
    Route::post('reset-password', [AuthController::class, 'resetPassword']);
});

Route::get('genres', [CatalogController::class, 'genres']);
Route::get('cinemas', [CatalogController::class, 'cinemas']);
Route::get('films', [FilmController::class, 'index']);
Route::get('films/{film}', [FilmController::class, 'show']);
Route::get('films/{film}/schedules', [FilmController::class, 'schedules']);
Route::get('films/{film}/reviews', [FilmController::class, 'reviews']);
Route::get('schedules/{schedule}/seats', [ScheduleController::class, 'seats']);

/*
|--------------------------------------------------------------------------
| Pengguna login
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->group(function () {
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::get('me', [AuthController::class, 'me']);
    Route::put('me', [AuthController::class, 'updateProfile']);

    Route::get('bookings', [BookingController::class, 'index']);
    Route::post('bookings', [BookingController::class, 'store']);
    Route::get('bookings/{booking}', [BookingController::class, 'show']);
    Route::post('bookings/{booking}/cancel', [BookingController::class, 'cancel']);

    // Payment Simulator
    Route::get('payments/{booking}', [PaymentController::class, 'show']);
    Route::post('payments/{booking}/method', [PaymentController::class, 'selectMethod']);
    Route::post('payments/{booking}/simulate', [PaymentController::class, 'simulate']);

    Route::post('films/{film}/reviews', [ReviewController::class, 'store']);
    Route::put('reviews/{review}', [ReviewController::class, 'update']);
    Route::delete('reviews/{review}', [ReviewController::class, 'destroy']);

    /*
    |----------------------------------------------------------------------
    | Admin
    |----------------------------------------------------------------------
    */
    Route::middleware('admin')->prefix('admin')->group(function () {
        Route::get('dashboard', [Admin\ReportController::class, 'dashboard']);
        Route::get('reports/sales', [Admin\ReportController::class, 'sales']);
        Route::get('reports/sales/export', [Admin\ReportController::class, 'export']);

        Route::apiResource('cinemas', Admin\CinemaController::class)->except('show');
        Route::apiResource('studios', Admin\StudioController::class)->only(['store', 'update', 'destroy']);
        Route::apiResource('genres', Admin\GenreController::class)->except('show');
        Route::get('films', [Admin\FilmController::class, 'index']);
        Route::post('films', [Admin\FilmController::class, 'store']);
        Route::put('films/{film:id}', [Admin\FilmController::class, 'update']);
        Route::delete('films/{film:id}', [Admin\FilmController::class, 'destroy']);
        Route::apiResource('schedules', Admin\ScheduleController::class)->except('show');
        Route::get('reviews', [Admin\ReviewController::class, 'index']);
        Route::delete('reviews/{review}', [Admin\ReviewController::class, 'destroy']);
        Route::get('bookings', [Admin\BookingController::class, 'index']);
        Route::get('activity-logs', [Admin\ActivityLogController::class, 'index']);
    });
});
