<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Schedule;
use App\Services\BookingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

class BookingController extends Controller
{
    public function __construct(private BookingService $bookings) {}

    public function index(Request $request): Collection
    {
        $this->bookings->expireStale();

        return $request->user()->bookings()
            ->with(Booking::displayRelations())
            ->latest()
            ->get();
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'schedule_id' => ['required', 'integer', 'exists:schedules,id'],
            'seat_ids' => ['required', 'array', 'min:1', 'max:'.BookingService::MAX_SEATS],
            'seat_ids.*' => ['integer', 'distinct'],
        ], [
            'seat_ids.required' => 'Pilih minimal 1 kursi.',
            'seat_ids.max' => 'Maksimal '.BookingService::MAX_SEATS.' kursi per pemesanan.',
        ]);

        $booking = $this->bookings->create(
            $request->user(),
            Schedule::findOrFail($data['schedule_id']),
            $data['seat_ids'],
        );

        return response()->json($booking, 201);
    }

    public function show(Request $request, Booking $booking): Booking
    {
        $this->authorizeOwner($request, $booking);
        $this->bookings->expireStale();

        return $booking->refresh()->load(Booking::displayRelations());
    }

    public function cancel(Request $request, Booking $booking): Booking
    {
        $this->authorizeOwner($request, $booking);
        $this->bookings->cancel($booking);

        return $booking->refresh()->load(Booking::displayRelations());
    }

    public static function authorizeOwner(Request $request, Booking $booking): void
    {
        abort_unless($booking->user_id === $request->user()->id, 404);
    }
}
