<?php

namespace App\Mail;

use App\Models\Booking;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AccountCredentials extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Booking $booking, public string $password) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Tài khoản Homer của bạn');
    }

    public function content(): Content
    {
        return new Content(view: 'emails.account-credentials');
    }
}
