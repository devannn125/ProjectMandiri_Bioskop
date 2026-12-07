<?php

namespace App\Services\Payments;

use App\Mail\TicketPaidMail;
use App\Models\Booking;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Satu-satunya tempat yang mengubah status pembayaran & booking.
 * Dipanggil oleh endpoint simulasi (dan nanti oleh webhook gateway asli).
 */
class PaymentService
{
    public function __construct(private PaymentGateway $gateway) {}

    /** Ambil pembayaran aktif; buat percobaan baru jika percobaan sebelumnya gagal. */
    public function activePayment(Booking $booking): Payment
    {
        $payment = $booking->payment;

        if (! $payment || $payment->status === Payment::STATUS_FAILED) {
            $payment = $this->gateway->createTransaction($booking);
            $booking->setRelation('payment', $payment);
        }

        return $payment;
    }

    public function selectMethod(Booking $booking, string $paymentType): Payment
    {
        $this->ensurePayable($booking);

        return $this->gateway->selectMethod($this->activePayment($booking), $paymentType);
    }

    /**
     * Proses hasil pembayaran: 'success' atau 'failed'. Idempoten.
     */
    public function handleNotification(Payment $payment, string $result, array $raw = []): Payment
    {
        $paidBooking = DB::transaction(function () use ($payment, $result, $raw) {
            $payment = Payment::lockForUpdate()->findOrFail($payment->id);
            $booking = Booking::lockForUpdate()->findOrFail($payment->booking_id);

            if ($payment->status === Payment::STATUS_SUCCESS) {
                return null; // sudah diproses sebelumnya
            }

            $this->ensurePayable($booking);

            if ($result !== Payment::STATUS_SUCCESS) {
                $payment->update(['status' => Payment::STATUS_FAILED, 'raw_response' => $raw]);

                return null;
            }

            $payment->update([
                'status' => Payment::STATUS_SUCCESS,
                'transaction_id' => $payment->transaction_id ?? (string) Str::uuid(),
                'paid_at' => now(),
                'raw_response' => $raw,
            ]);
            $booking->update(['status' => Booking::STATUS_PAID, 'paid_at' => now()]);

            return $booking;
        });

        if ($paidBooking) {
            $paidBooking->load(Booking::displayRelations(), 'user');
            Mail::to($paidBooking->user)->queue(new TicketPaidMail($paidBooking));
        }

        return $payment->refresh();
    }

    private function ensurePayable(Booking $booking): void
    {
        if (! $booking->isPayable()) {
            throw ValidationException::withMessages([
                'booking' => $booking->isPending()
                    ? 'Batas waktu pembayaran sudah habis.'
                    : 'Booking ini tidak dapat dibayar (status: '.$booking->status.').',
            ]);
        }
    }
}
