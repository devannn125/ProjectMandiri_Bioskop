<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Film;
use App\Models\Review;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

class FilmController extends Controller
{
    /**
     * GET /films?search=&genre=&min_rating=&age_rating=&status=
     */
    public function index(Request $request): Collection
    {
        $request->validate([
            'status' => ['nullable', 'in:now_showing,coming_soon'],
            'min_rating' => ['nullable', 'numeric', 'between:1,5'],
        ]);

        return Film::withStats()
            ->where('status', '!=', 'ended')
            ->when($request->search, fn ($q, $s) => $q->where('title', 'like', "%{$s}%"))
            ->when($request->genre, fn ($q, $g) => $q->whereHas('genres', fn ($q) => $q->where('genres.id', $g)))
            ->when($request->age_rating, fn ($q, $r) => $q->where('age_rating', $r))
            ->when($request->status, fn ($q, $s) => $q->where('status', $s))
            ->when($request->min_rating, fn ($q, $r) => $q->having('reviews_avg_rating', '>=', $r))
            ->orderByRaw("FIELD(status, 'now_showing', 'coming_soon')")
            ->orderByDesc('release_date')
            ->get();
    }

    public function show(Film $film): Film
    {
        abort_if($film->status === 'ended', 404);

        return $film->loadAvg('reviews', 'rating')->loadCount('reviews')->load('genres');
    }

    /**
     * GET /films/{film}/schedules?date=YYYY-MM-DD&cinema_id=
     */
    public function schedules(Request $request, Film $film): Collection
    {
        $request->validate(['date' => ['nullable', 'date_format:Y-m-d']]);

        $date = $request->date ? Carbon::parse($request->date) : today();

        return $film->schedules()
            ->with('studio.cinema')
            ->withCount(['bookingSeats as booked_seats_count'])
            ->whereDate('start_time', $date)
            ->where('start_time', '>', now())
            ->when($request->cinema_id, fn ($q, $id) => $q->whereHas('studio', fn ($q) => $q->where('cinema_id', $id)))
            ->orderBy('start_time')
            ->get();
    }

    /**
     * GET /films/{film}/reviews — daftar review + status apakah pengguna boleh menulis review.
     */
    public function reviews(Request $request, Film $film): array
    {
        $user = $request->user('sanctum');

        $reviews = $film->reviews()->with('user:id,name')->latest()->get();
        $myReview = $user ? $reviews->firstWhere('user.id', $user->id) : null;

        return [
            'data' => $reviews,
            'my_review' => $myReview,
            'can_review' => $user ? self::hasWatched($user->id, $film->id) : false,
        ];
    }

    /** Pengguna boleh mereview jika punya tiket lunas untuk film ini dan jadwalnya sudah lewat. */
    public static function hasWatched(int $userId, int $filmId): bool
    {
        return Booking::where('user_id', $userId)
            ->where('status', Booking::STATUS_PAID)
            ->whereHas('schedule', fn ($q) => $q->where('film_id', $filmId)->where('start_time', '<=', now()))
            ->exists();
    }
}
