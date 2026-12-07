<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Film;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class FilmController extends Controller
{
    public function index(Request $request): Collection
    {
        return Film::withStats()
            ->withCount('schedules')
            ->when($request->search, fn ($q, $s) => $q->where('title', 'like', "%{$s}%"))
            ->when($request->status, fn ($q, $s) => $q->where('status', $s))
            ->latest()
            ->get();
    }

    /** POST multipart/form-data */
    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);

        $film = DB::transaction(function () use ($request, $data) {
            $film = Film::create([
                ...collect($data)->except(['genre_ids', 'poster'])->all(),
                'slug' => $this->uniqueSlug($data['title']),
                'poster_path' => $request->file('poster')?->store('posters', 'public'),
            ]);
            $film->genres()->sync($data['genre_ids']);

            return $film;
        });

        ActivityLog::record('create', $film, "Menambah film {$film->title}");

        return response()->json($film->load('genres'), 201);
    }

    /** POST multipart/form-data dengan _method=PUT */
    public function update(Request $request, Film $film): Film
    {
        $data = $this->validated($request, $film);

        DB::transaction(function () use ($request, $film, $data) {
            $attributes = collect($data)->except(['genre_ids', 'poster'])->all();

            if ($film->title !== $data['title']) {
                $attributes['slug'] = $this->uniqueSlug($data['title'], $film->id);
            }

            if ($request->hasFile('poster')) {
                if ($film->poster_path) {
                    Storage::disk('public')->delete($film->poster_path);
                }
                $attributes['poster_path'] = $request->file('poster')->store('posters', 'public');
            }

            $film->update($attributes);
            $film->genres()->sync($data['genre_ids']);
        });

        ActivityLog::record('update', $film, "Mengubah film {$film->title}");

        return $film->load('genres');
    }

    /** Soft delete: film yang punya riwayat jadwal tetap tersimpan untuk laporan. */
    public function destroy(Film $film): JsonResponse
    {
        if ($film->schedules()->upcoming()->exists()) {
            return response()->json([
                'message' => 'Film ini masih memiliki jadwal tayang yang akan datang. Hapus jadwalnya terlebih dahulu.',
            ], 422);
        }

        $film->delete();
        ActivityLog::record('delete', $film, "Menghapus film {$film->title}");

        return response()->json(['message' => 'Film dihapus.']);
    }

    private function validated(Request $request, ?Film $film = null): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:150', Rule::unique('films')->ignore($film?->id)],
            'synopsis' => ['required', 'string', 'max:3000'],
            'duration_minutes' => ['required', 'integer', 'min:1', 'max:400'],
            'age_rating' => ['required', 'in:SU,13+,17+,21+'],
            'release_date' => ['required', 'date'],
            'trailer_url' => ['nullable', 'url', 'max:255'],
            'status' => ['required', 'in:coming_soon,now_showing,ended'],
            'genre_ids' => ['required', 'array', 'min:1'],
            'genre_ids.*' => ['integer', 'exists:genres,id'],
            'poster' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ], [], [
            'title' => 'judul',
            'synopsis' => 'sinopsis',
            'duration_minutes' => 'durasi',
            'genre_ids' => 'genre',
        ]);
    }

    private function uniqueSlug(string $title, ?int $ignoreId = null): string
    {
        $base = Str::slug($title);
        $slug = $base;
        $i = 2;
        while (Film::withTrashed()->where('slug', $slug)->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }
}
