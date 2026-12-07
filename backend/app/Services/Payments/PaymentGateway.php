<?php

namespace App\Services\Payments;

use App\Models\Booking;
use App\Models\Payment;

/**
 * Kontrak payment gateway. Implementasi saat ini: SimulatorGateway.
 * Untuk memakai gateway asli (mis. Midtrans Sandbox), buat class baru yang
 * mengimplementasikan interface ini lalu daftarkan di AppServiceProvider.
 */
interface PaymentGateway
{
    /** Nama driver yang disimpan di kolom payments.driver. */
    public function name(): string;

    /** Buat transaksi pembayaran baru (status pending) untuk booking. */
    public function createTransaction(Booking $booking): Payment;

    /** Set metode pembayaran yang dipilih pengguna (QRIS, VA, dll.). */
    public function selectMethod(Payment $payment, string $paymentType): Payment;
}
