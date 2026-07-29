<?php

namespace App\Mail;

use App\Models\Booking;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class BookingConfirmed extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Booking $booking, public ?string $generatedPassword = null) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Xác nhận đặt phòng '.$this->booking->ma_don);
    }

    public function content(): Content
    {
        return new Content(view: 'emails.booking-confirmed');
    }
}
