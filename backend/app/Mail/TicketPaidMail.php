<?php

namespace App\Mail;

use App\Models\Booking;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class TicketPaidMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public Booking $booking) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'E-Ticket '.$this->booking->booking_code.' – '.$this->booking->schedule->film->title);
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.ticket-paid', with: [
            'ticketUrl' => rtrim(config('app.frontend_url'), '/').'/tickets/'.$this->booking->booking_code,
        ]);
    }
}
