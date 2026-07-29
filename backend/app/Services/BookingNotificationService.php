<?php

namespace App\Services;

use App\Mail\BookingCancelled;
use App\Mail\BookingConfirmed;
use App\Mail\AccountCredentials;
use App\Models\Booking;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Cache;

class BookingNotificationService
{
    public function confirmationAfterResponse(Booking $booking, ?string $generatedPassword = null): void
    {
        app()->terminating(fn () => $this->sendConfirmation($booking, $generatedPassword));
    }

    public function cancellationAfterResponse(Booking $booking): void
    {
        app()->terminating(fn () => $this->sendCancellation($booking));
    }

    public function accountCredentialsAfterResponse(Booking $booking, string $password): void
    {
        // Kept for backwards compatibility with callers outside the payment
        // flow. New bookings store the password and include it in the single
        // confirmation email sent after payment.
        $this->rememberGeneratedPassword($booking, $password);
    }

    public function rememberGeneratedPassword(Booking $booking, string $password): void
    {
        Cache::put($this->passwordCacheKey($booking), $password, now()->addMinutes(30));
    }

    public function consumeGeneratedPassword(Booking $booking): ?string
    {
        return Cache::pull($this->passwordCacheKey($booking));
    }

    private function sendAccountCredentials(Booking $booking, string $password): void
    {
        if (! filter_var($booking->email_khach, FILTER_VALIDATE_EMAIL)) {
            return;
        }

        try {
            Mail::to($booking->email_khach)->send(new AccountCredentials($booking, $password));
        } catch (\Throwable $exception) {
            Log::warning('Could not send new account credentials.', [
                'booking' => $booking->ma_don,
                'error' => $exception->getMessage(),
            ]);
        }
    }

    private function sendConfirmation(Booking $booking, ?string $generatedPassword): void
    {
        if (! filter_var($booking->email_khach, FILTER_VALIDATE_EMAIL)) {
            return;
        }

        try {
            Mail::to($booking->email_khach)->send(new BookingConfirmed($booking, $generatedPassword));
        } catch (\Throwable $exception) {
            Log::warning('Could not send booking confirmation.', [
                'booking' => $booking->ma_don,
                'error' => $exception->getMessage(),
            ]);
        }
    }

    private function sendCancellation(Booking $booking): void
    {
        if (! filter_var($booking->email_khach, FILTER_VALIDATE_EMAIL)) {
            return;
        }

        try {
            Mail::to($booking->email_khach)->send(new BookingCancelled($booking));
        } catch (\Throwable $exception) {
            Log::warning('Could not send booking cancellation.', [
                'booking' => $booking->ma_don,
                'error' => $exception->getMessage(),
            ]);
        }
    }

    private function passwordCacheKey(Booking $booking): string
    {
        return 'homer_booking_generated_password_'.$booking->ma_don;
    }
}
