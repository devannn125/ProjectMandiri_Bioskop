<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\BookingSeat;
use App\Models\Payment;
use App\Models\Schedule;
use App\Models\Seat;
use App\Models\User;
use App\Services\Payments\PaymentGateway;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class BookingService
{
    public const MAX_SEATS = 6;

    public function __construct(private PaymentGateway $gateway) {}

    public static function holdMinutes(): int
    {
        return (int) config('services.booking.hold_minutes', 10);
    }

    /**
     * Ubah booking pending yang lewat batas waktu menjadi expired dan lepaskan kursinya.
     * Dipanggil oleh scheduler setiap menit dan juga sebelum denah kursi ditampilkan.
     */
    public function expireStale(): int
    {
        $ids = Booking::where('status', Booking::STATUS_PENDING)
            ->where('expires_at', '<', now())
            ->pluck('id');

        if ($ids->isEmpty()) {
            return 0;
        }

        DB::transaction(function () use ($ids) {
            Booking::whereIn('id', $ids)->update(['status' => Booking::STATUS_EXPIRED]);
            Payment::whereIn('booking_id', $ids)
                ->where('status', Payment::STATUS_PENDING)
                ->update(['status' => Payment::STATUS_EXPIRED]);
            BookingSeat::whereIn('booking_id', $ids)->delete();
        });

        return $ids->count();
    }

    /**
     * Denah kursi studio untuk sebuah jadwal beserta statusnya: available | locked | booked.
     */
    public function seatMap(Schedule $schedule): Collection
    {
        $this->expireStale();

        $taken = BookingSeat::query()
            ->join('bookings', 'bookings.id', '=', 'booking_seats.booking_id')
            ->where('booking_seats.schedule_id', $schedule->id)
            ->pluck('bookings.status', 'booking_seats.seat_id');

        return $schedule->studio->seats->map(fn (Seat $seat) => [
            'id' => $seat->id,
            'row_label' => $seat->row_label,
            'seat_number' => $seat->seat_number,
            'status' => match ($taken[$seat->id] ?? null) {
                Booking::STATUS_PAID => 'booked',
                Booking::STATUS_PENDING => 'locked',
                default => 'available',
            },
        ]);
    }

    /**
     * Buat booking pending, kunci kursi, dan siapkan transaksi pembayaran.
     *
     * @param  int[]  $seatIds
     */
    public function create(User $user, Schedule $schedule, array $seatIds): Booking
    {
        if ($schedule->start_time->isPast()) {
            throw ValidationException::withMessages(['schedule_id' => 'Jadwal ini sudah dimulai.']);
        }

        $seatIds = array_values(array_unique($seatIds));
        $seats = Seat::where('studio_id', $schedule->studio_id)->whereIn('id', $seatIds)->get();

        if ($seats->count() !== count($seatIds)) {
            throw ValidationException::withMessages(['seat_ids' => 'Kursi tidak valid untuk studio ini.']);
        }

        $this->expireStale();

        try {
            $booking = DB::transaction(function () use ($user, $schedule, $seats) {
                $booking = Booking::create([
                    'booking_code' => $this->generateCode(),
                    'user_id' => $user->id,
                    'schedule_id' => $schedule->id,
                    'seat_count' => $seats->count(),
                    'seat_labels' => $seats->sortBy(['row_label', 'seat_number'])->map->label()->implode(', '),
                    'total_price' => $schedule->price * $seats->count(),
                    'status' => Booking::STATUS_PENDING,
                    'expires_at' => now()->addMinutes(self::holdMinutes()),
                ]);

                // UNIQUE(schedule_id, seat_id) membuat insert gagal jika kursi sudah diambil orang lain.
                $booking->bookingSeats()->createMany($seats->map(fn (Seat $seat) => [
                    'schedule_id' => $schedule->id,
                    'seat_id' => $seat->id,
                    'price' => $schedule->price,
                ])->all());

                $this->gateway->createTransaction($booking);

                return $booking;
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'seat_ids' => 'Maaf, sebagian kursi yang dipilih baru saja dipesan orang lain. Silakan pilih kursi lain.',
            ]);
        }

        return $booking->load(Booking::displayRelations());
    }

    /** Batalkan booking yang belum dibayar dan lepaskan kursinya. */
    public function cancel(Booking $booking): void
    {
        if (! $booking->isPending()) {
            throw ValidationException::withMessages(['booking' => 'Hanya booking yang belum dibayar yang dapat dibatalkan.']);
        }

        DB::transaction(function () use ($booking) {
            $booking->update(['status' => Booking::STATUS_CANCELLED]);
            $booking->payments()->where('status', Payment::STATUS_PENDING)->update(['status' => Payment::STATUS_EXPIRED]);
            $booking->bookingSeats()->delete();
        });
    }

    private function generateCode(): string
    {
        do {
            $code = 'BKS-'.strtoupper(Str::random(8));
        } while (Booking::where('booking_code', $code)->exists());

        return $code;
    }
}
