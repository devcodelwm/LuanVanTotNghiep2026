<?php

namespace App\Mail;

use App\Models\Booking;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Str;

class BookingCancelled extends Mailable
{
    use Queueable, SerializesModels;

    public bool $hostInitiated;

    public bool $refunded;

    public int $refundAmount;

    public function __construct(public Booking $booking)
    {
        $normalizedRefundInfo = Str::lower(Str::ascii((string) $booking->thong_tin_hoan_coc));
        $normalizedStatus = Str::lower(Str::ascii((string) $booking->trang_thai));

        $this->hostInitiated = Str::contains($normalizedRefundInfo, 'chu dong huy');
        $this->refunded = Str::contains($normalizedStatus, 'hoan coc');
        $this->refundAmount = $this->refunded ? (int) $booking->tien_da_coc : 0;
    }

    public function envelope(): Envelope
    {
        $subject = $this->hostInitiated
            ? 'Thông báo hủy đơn đặt phòng '.$this->booking->ma_don.' - Homer'
            : 'Yêu cầu hủy đơn '.$this->booking->ma_don.' đã được duyệt - Homer';

        return new Envelope(subject: $subject);
    }

    public function content(): Content
    {
        return new Content(view: 'emails.booking-cancelled');
    }
}
