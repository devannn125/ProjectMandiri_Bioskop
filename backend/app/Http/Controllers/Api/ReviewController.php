<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Film;
use App\Models\Review;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class ReviewController extends Controller
{
    private const RULES = [
        'rating' => ['required', 'integer', 'between:1,5'],
        'content' => ['required', 'string', 'min:20', 'max:500'],
    ];

    public function store(Request $request, Film $film): JsonResponse
    {
        $data = $request->validate(self::RULES);
        $user = $request->user();

        if (! FilmController::hasWatched($user->id, $film->id)) {
            throw ValidationException::withMessages(['content' => 'Anda hanya dapat mereview film yang sudah Anda tonton.']);
        }

        if (Review::where('user_id', $user->id)->where('film_id', $film->id)->exists()) {
            throw ValidationException::withMessages(['content' => 'Anda sudah menulis review untuk film ini. Silakan edit review Anda.']);
        }

        $review = Review::create([...$data, 'user_id' => $user->id, 'film_id' => $film->id]);

        return response()->json($review->load('user:id,name'), 201);
    }

    public function update(Request $request, Review $review): Review
    {
        abort_unless($review->user_id === $request->user()->id, 404);

        $review->update($request->validate(self::RULES));

        return $review->load('user:id,name');
    }

    public function destroy(Request $request, Review $review): JsonResponse
    {
        abort_unless($review->user_id === $request->user()->id, 404);

        $review->delete();

        return response()->json(['message' => 'Review dihapus.']);
    }
}
