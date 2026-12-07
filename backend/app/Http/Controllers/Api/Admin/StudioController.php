<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Studio;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class StudioController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);

        $studio = DB::transaction(function () use ($data) {
            $studio = Studio::create(['cinema_id' => $data['cinema_id'], 'name' => $data['name']]);
            $studio->generateSeats($data['rows'], $data['seats_per_row']);

            return $studio;
        });

        ActivityLog::record('create', $studio, "Menambah {$studio->name} ({$studio->capacity} kursi)");

        return response()->json(self::appendLayout($studio), 201);
    }

    public function update(Request $request, Studio $studio): Studio
    {
        $data = $this->validated($request, $studio);
        [$rows, $perRow] = self::layout($studio);
        $layoutChanged = $rows !== (int) $data['rows'] || $perRow !== (int) $data['seats_per_row'];

        if ($layoutChanged && $studio->schedules()->exists()) {
            throw ValidationException::withMessages(['rows' => 'Denah kursi tidak dapat diubah karena studio sudah memiliki jadwal.']);
        }

        DB::transaction(function () use ($studio, $data, $layoutChanged) {
            $studio->update(['name' => $data['name']]);
            if ($layoutChanged) {
                $studio->generateSeats($data['rows'], $data['seats_per_row']);
            }
        });

        ActivityLog::record('update', $studio, "Mengubah {$studio->name}");

        return self::appendLayout($studio->refresh());
    }

    public function destroy(Studio $studio): JsonResponse
    {
        if ($studio->schedules()->exists()) {
            throw ValidationException::withMessages(['studio' => 'Studio ini sudah memiliki jadwal sehingga tidak dapat dihapus.']);
        }

        $studio->delete();
        ActivityLog::record('delete', $studio, "Menghapus {$studio->name}");

        return response()->json(['message' => 'Studio dihapus.']);
    }

    /** [jumlah baris, kursi per baris] dari denah yang tersimpan. */
    public static function layout(Studio $studio): array
    {
        $row = DB::table('seats')->where('studio_id', $studio->id)
            ->selectRaw('COUNT(DISTINCT row_label) as rows_count, MAX(seat_number) as per_row')
            ->first();

        return [(int) $row->rows_count, (int) $row->per_row];
    }

    public static function appendLayout(Studio $studio): Studio
    {
        [$rows, $perRow] = self::layout($studio);

        return $studio->setAttribute('rows', $rows)->setAttribute('seats_per_row', $perRow);
    }

    private function validated(Request $request, ?Studio $studio = null): array
    {
        $cinemaId = $studio?->cinema_id ?? $request->input('cinema_id');

        return $request->validate([
            'cinema_id' => [$studio ? 'nullable' : 'required', 'exists:cinemas,id'],
            'name' => ['required', 'string', 'max:50',
                Rule::unique('studios')->where('cinema_id', $cinemaId)->ignore($studio?->id)],
            'rows' => ['required', 'integer', 'between:1,26'],
            'seats_per_row' => ['required', 'integer', 'between:1,30'],
        ]);
    }
}
