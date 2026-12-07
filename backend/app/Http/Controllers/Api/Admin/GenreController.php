<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Genre;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;

class GenreController extends Controller
{
    public function index(): Collection
    {
        return Genre::withCount('films')->orderBy('name')->get();
    }

    public function store(Request $request): JsonResponse
    {
        $genre = Genre::create($request->validate(['name' => ['required', 'string', 'max:50', 'unique:genres,name']]));
        ActivityLog::record('create', $genre, "Menambah genre {$genre->name}");

        return response()->json($genre, 201);
    }

    public function update(Request $request, Genre $genre): Genre
    {
        $genre->update($request->validate(['name' => ['required', 'string', 'max:50', Rule::unique('genres')->ignore($genre->id)]]));
        ActivityLog::record('update', $genre, "Mengubah genre {$genre->name}");

        return $genre;
    }

    public function destroy(Genre $genre): JsonResponse
    {
        $genre->delete();
        ActivityLog::record('delete', $genre, "Menghapus genre {$genre->name}");

        return response()->json(['message' => 'Genre dihapus.']);
    }
}
