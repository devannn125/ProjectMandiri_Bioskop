<x-mail::message>
# Pembayaran Berhasil 🎬

Halo {{ $booking->user->name }}, terima kasih telah memesan tiket di {{ config('app.name') }}.

<x-mail::panel>
**Kode Booking:** {{ $booking->booking_code }}
</x-mail::panel>

<x-mail::table>
| | |
|:--|:--|
| Film | {{ $booking->schedule->film->title }} |
| Bioskop | {{ $booking->schedule->studio->cinema->name }} |
| Studio | {{ $booking->schedule->studio->name }} |
| Jadwal | {{ $booking->schedule->start_time->translatedFormat('l, d F Y H:i') }} WIB |
| Kursi | {{ $booking->seat_labels }} |
| Total | Rp {{ number_format($booking->total_price, 0, ',', '.') }} |
</x-mail::table>

<x-mail::button :url="$ticketUrl">
Lihat E-Ticket
</x-mail::button>

Tunjukkan QR code pada e-ticket kepada petugas bioskop.

Salam,<br>
{{ config('app.name') }}
</x-mail::message>
