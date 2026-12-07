<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Schedule;
use App\Services\BookingService;

class ScheduleController extends Controller
{
    /** GET /schedules/{schedule}/seats — info jadwal + denah kursi beserta status. */
    public function seats(Schedule $schedule, BookingService $bookings): array
    {
        $schedule->load(['film.genres', 'studio.cinema']);

        return [
            'schedule' => $schedule,
            'seats' => $bookings->seatMap($schedule),
            'hold_minutes' => BookingService::holdMinutes(),
            'max_seats' => BookingService::MAX_SEATS,
        ];
    }
}
