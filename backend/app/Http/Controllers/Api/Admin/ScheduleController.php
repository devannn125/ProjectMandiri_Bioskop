<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Booking;
use App\Models\Film;
use App\Models\Schedule;
use App\Services\BookingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ScheduleController extends Controller
{
    public function __construct(private BookingService $bookings) {}

    /** GET /admin/schedules?date=&cinema_id=&film_id= */
    public function index(Request $request): Collection
    {
        $request->validate(['date' => ['nullable', 'date_format:Y-m-d']]);
        $date = $request->date ? Carbon::parse($request->date) : today();

        return Schedule::with(['film:id,title,slug,duration_minutes', 'studio.cinema'])
            ->withCount(['bookingSeats as booked_seats_count' => fn ($q) => $q->whereHas('booking', fn ($q) => $q->where('status', Booking::STATUS_PAID))])
            ->whereDate('start_time', $date)
            ->when($request->cinema_id, fn ($q, $id) => $q->whereHas('studio', fn ($q) => $q->where('cinema_id', $id)))
            ->when($request->film_id, fn ($q, $id) => $q->where('film_id', $id))
            ->orderBy('start_time')
            ->get();
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $schedule = Schedule::create($data);
        $schedule->load('film:id,title', 'studio.cinema');

        ActivityLog::record('create', $schedule, "Menambah jadwal {$schedule->film->title} – {$schedule->studio->name}, {$schedule->start_time->format('d/m/Y H:i')}");

        return response()->json($schedule, 201);
    }

    public function update(Request $request, Schedule $schedule): Schedule
    {
        $data = $this->validated($request, $schedule);

        $timeChanged = ! $schedule->start_time->equalTo($data['start_time'])
            || $schedule->studio_id !== (int) $data['studio_id']
            || $schedule->film_id !== (int) $data['film_id'];

        if ($timeChanged && $schedule->hasPaidBookings()) {
            throw ValidationException::withMessages([
                'start_time' => 'Film, studio, atau waktu tidak dapat diubah karena sudah ada tiket terjual. Hanya harga yang dapat diubah.',
            ]);
        }

        DB::transaction(function () use ($schedule, $data, $timeChanged) {
            if ($timeChanged) {
                $this->cancelPendingBookings($schedule);
            }
            $schedule->update($data);
        });

        $schedule->load('film:id,title', 'studio.cinema');
        ActivityLog::record('update', $schedule, "Mengubah jadwal {$schedule->film->title} – {$schedule->studio->name}, {$schedule->start_time->format('d/m/Y H:i')}");

        return $schedule;
    }

    public function destroy(Schedule $schedule): JsonResponse
    {
        if ($schedule->hasPaidBookings()) {
            throw ValidationException::withMessages(['schedule' => 'Jadwal ini sudah memiliki tiket terjual sehingga tidak dapat dihapus.']);
        }

        $schedule->load('film:id,title', 'studio');

        DB::transaction(function () use ($schedule) {
            $this->cancelPendingBookings($schedule);
            $schedule->bookings()->delete();
            $schedule->delete();
        });

        ActivityLog::record('delete', $schedule, "Menghapus jadwal {$schedule->film->title} – {$schedule->studio->name}, {$schedule->start_time->format('d/m/Y H:i')}");

        return response()->json(['message' => 'Jadwal dihapus.']);
    }

    private function cancelPendingBookings(Schedule $schedule): void
    {
        $schedule->bookings()->where('status', Booking::STATUS_PENDING)->get()
            ->each(fn (Booking $b) => $this->bookings->cancel($b));
    }

    private function validated(Request $request, ?Schedule $schedule = null): array
    {
        $data = $request->validate([
            'film_id' => ['required', 'exists:films,id'],
            'studio_id' => ['required', 'exists:studios,id'],
            'start_time' => array_filter(['required', 'date_format:Y-m-d H:i', $schedule ? null : 'after:now']),
            'price' => ['required', 'numeric', 'min:0', 'max:1000000'],
        ], ['start_time.after' => 'Waktu mulai harus setelah waktu sekarang.'], ['start_time' => 'waktu mulai', 'price' => 'harga']);

        $film = Film::findOrFail($data['film_id']);
        if ($film->status === 'ended') {
            throw ValidationException::withMessages(['film_id' => 'Film ini sudah selesai tayang.']);
        }

        $start = Carbon::createFromFormat('Y-m-d H:i', $data['start_time']);
        $end = $start->copy()->addMinutes($film->duration_minutes);

        if ($conflict = Schedule::findConflict((int) $data['studio_id'], $start, $end, $schedule?->id)) {
            throw ValidationException::withMessages([
                'start_time' => sprintf(
                    'Bentrok dengan jadwal "%s" pukul %s–%s (termasuk jeda %d menit).',
                    $conflict->film->title,
                    $conflict->start_time->format('H:i'),
                    $conflict->end_time->format('H:i'),
                    Schedule::CLEANING_BUFFER_MINUTES,
                ),
            ]);
        }

        return [...$data, 'start_time' => $start, 'end_time' => $end];
    }
}
