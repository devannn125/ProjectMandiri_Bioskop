<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Review;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    public function index(Request $request): LengthAwarePaginator
    {
        return Review::with(['user:id,name', 'film:id,title,slug'])
            ->when($request->search, fn ($q, $s) => $q->where('content', 'like', "%{$s}%")
                ->orWhereHas('user', fn ($q) => $q->where('name', 'like', "%{$s}%")))
            ->when($request->film_id, fn ($q, $id) => $q->where('film_id', $id))
            ->when($request->rating, fn ($q, $r) => $q->where('rating', $r))
            ->latest()
            ->paginate(15);
    }

    public function destroy(Review $review): JsonResponse
    {
        $review->load('user:id,name', 'film:id,title');
        $review->delete();
        ActivityLog::record('delete', $review, "Menghapus review {$review->user->name} untuk film {$review->film->title}");

        return response()->json(['message' => 'Review dihapus.']);
    }
}
