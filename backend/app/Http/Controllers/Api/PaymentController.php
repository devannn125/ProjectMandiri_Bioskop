<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Payment;
use App\Services\BookingService;
use App\Services\Payments\PaymentService;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/**
 * Endpoint Payment Simulator. Hanya aktif jika PAYMENT_DRIVER=simulator.
 */
class PaymentController extends Controller
{
    public function __construct(private PaymentService $payments, private BookingService $bookings) {}

    /** GET /payments/{booking} — data halaman pembayaran. */
    public function show(Request $request, Booking $booking): array
    {
        BookingController::authorizeOwner($request, $booking);
        $this->bookings->expireStale();
        $booking->refresh();

        if ($booking->isPayable()) {
            $this->payments->activePayment($booking);
        }

        return [
            'booking' => $booking->load(Booking::displayRelations()),
            'driver' => config('services.payment.driver'),
            'server_time' => now(),
        ];
    }

    /** POST /payments/{booking}/method {payment_type} */
    public function selectMethod(Request $request, Booking $booking): Payment
    {
        BookingController::authorizeOwner($request, $booking);

        $data = $request->validate(['payment_type' => ['required', 'in:'.implode(',', Payment::TYPES)]]);

        return $this->payments->selectMethod($booking, $data['payment_type']);
    }

    /** POST /payments/{booking}/simulate {result: success|failed} */
    public function simulate(Request $request, Booking $booking): array
    {
        abort_unless(config('services.payment.driver') === 'simulator', 404);
        BookingController::authorizeOwner($request, $booking);

        $data = $request->validate(['result' => ['required', 'in:success,failed']]);

        $payment = $this->payments->activePayment($booking);
        if ($payment->payment_type === null) {
            throw ValidationException::withMessages(['payment_type' => 'Pilih metode pembayaran terlebih dahulu.']);
        }

        $this->payments->handleNotification($payment, $data['result'], [
            'simulated' => true,
            'result' => $data['result'],
            'at' => now()->toIso8601String(),
        ]);

        return ['booking' => $booking->refresh()->load(Booking::displayRelations())];
    }
}
