<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Cinema;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

class CinemaController extends Controller
{
    public function index(): Collection
    {
        return Cinema::withCount('studios')
            ->with(['studios' => fn ($q) => $q->withCount('schedules')])
            ->orderBy('city')->orderBy('name')
            ->get()
            ->each(fn (Cinema $c) => $c->studios->each(fn ($s) => StudioController::appendLayout($s)));
    }

    public function store(Request $request): JsonResponse
    {
        $cinema = Cinema::create($this->validated($request));
        ActivityLog::record('create', $cinema, "Menambah bioskop {$cinema->name}");

        return response()->json($cinema, 201);
    }

    public function update(Request $request, Cinema $cinema): Cinema
    {
        $cinema->update($this->validated($request));
        ActivityLog::record('update', $cinema, "Mengubah bioskop {$cinema->name}");

        return $cinema;
    }

    public function destroy(Cinema $cinema): JsonResponse
    {
        if ($cinema->studios()->whereHas('schedules')->exists()) {
            throw ValidationException::withMessages(['cinema' => 'Bioskop ini masih memiliki jadwal tayang sehingga tidak dapat dihapus.']);
        }

        $cinema->delete();
        ActivityLog::record('delete', $cinema, "Menghapus bioskop {$cinema->name}");

        return response()->json(['message' => 'Bioskop dihapus.']);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'city' => ['required', 'string', 'max:100'],
            'address' => ['required', 'string', 'max:255'],
        ]);
    }
}
