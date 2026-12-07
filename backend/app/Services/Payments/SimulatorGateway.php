<?php

namespace App\Services\Payments;

use App\Models\Booking;
use App\Models\Payment;
use Illuminate\Support\Str;

/**
 * Payment gateway tiruan untuk keperluan development/demo.
 * Tidak ada uang sungguhan yang diproses.
 */
class SimulatorGateway implements PaymentGateway
{
    public function name(): string
    {
        return 'simulator';
    }

    public function createTransaction(Booking $booking): Payment
    {
        return $booking->payments()->create([
            'driver' => $this->name(),
            'gateway_order_id' => 'SIM-'.$booking->booking_code.'-'.strtoupper(Str::random(4)),
            'amount' => $booking->total_price,
            'status' => Payment::STATUS_PENDING,
        ]);
    }

    public function selectMethod(Payment $payment, string $paymentType): Payment
    {
        $payment->update([
            'payment_type' => $paymentType,
            'va_number' => $paymentType === 'virtual_account'
                ? '8808'.str_pad((string) random_int(0, 999_999_999_999), 12, '0', STR_PAD_LEFT)
                : null,
        ]);

        return $payment;
    }
}
