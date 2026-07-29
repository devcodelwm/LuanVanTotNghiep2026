<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\RoomHold;
use App\Models\SePayTransaction;
use App\Services\BookingNotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class SePayIpnController extends Controller
{
    public function __construct(private readonly BookingNotificationService $notifications) {}

    public function __invoke(Request $request): JsonResponse
    {
        $secretKey = (string) config('services.sepay.secret_key');

        if ($secretKey === '') {
            Log::error('SePay IPN is not configured: SEPAY_SECRET_KEY is empty.');

            return response()->json(['success' => false, 'message' => 'SePay is not configured.'], 503);
        }

        $providedSecret = (string) $request->header('X-Secret-Key', '');
        if ($providedSecret === '' || ! hash_equals($secretKey, $providedSecret)) {
            return response()->json(['success' => false, 'message' => 'Unauthorized.'], 401);
        }

        $payload = $request->validate([
            'timestamp' => ['required', 'integer'],
            'notification_type' => ['required', 'string', 'max:50'],
            'order' => ['required', 'array'],
            'order.order_invoice_number' => ['required', 'string', 'max:191'],
            'order.order_currency' => ['required', 'string', 'size:3'],
            'order.order_amount' => ['required', 'numeric', 'min:0'],
            'transaction' => ['required', 'array'],
            'transaction.transaction_id' => ['required', 'string', 'max:191'],
            'transaction.transaction_status' => ['required', 'string', 'max:50'],
            'transaction.transaction_amount' => ['required', 'numeric', 'min:0'],
            'transaction.transaction_currency' => ['required', 'string', 'size:3'],
            'customer' => ['present', 'array'],
        ]);

        $notificationType = strtoupper($payload['notification_type']);
        $transactionStatus = strtoupper((string) $payload['transaction']['transaction_status']);
        $failureStatuses = ['FAILED', 'DECLINED', 'REJECTED', 'CANCELLED', 'EXPIRED', 'ERROR'];
        $isFailureNotification = in_array($notificationType, ['ORDER_FAILED', 'PAYMENT_FAILED', 'CHECKOUT_FAILED'], true)
            || in_array($transactionStatus, $failureStatuses, true);
        if ($notificationType !== 'ORDER_PAID' && ! $isFailureNotification) {
            return response()->json(['success' => true, 'message' => 'Notification acknowledged.']);
        }

        $result = DB::transaction(function () use ($payload, $notificationType, $isFailureNotification): array {
            $transactionId = (string) $payload['transaction']['transaction_id'];
            $bookingCode = trim((string) $payload['order']['order_invoice_number']);
            $booking = Booking::query()->where('ma_don', $bookingCode)->lockForUpdate()->first();
            $amount = (int) round((float) $payload['transaction']['transaction_amount']);
            $currency = strtoupper((string) $payload['transaction']['transaction_currency']);
            $transactionStatus = strtoupper((string) $payload['transaction']['transaction_status']);
            $status = 'da_thanh_toan';

            if (! $booking) {
                $status = 'khong_tim_thay_don';
            } elseif ($booking && $booking->trang_thai === 'het_han_thanh_toan') {
                $status = 'don_da_het_han';
            } elseif ($currency !== 'VND' || strtoupper((string) $payload['order']['order_currency']) !== 'VND') {
                $status = 'sai_tien_te';
            } elseif ($transactionStatus !== 'APPROVED') {
                $status = $isFailureNotification ? 'giao_dich_that_bai' : 'giao_dich_chua_duyet';
            } else {
                $expectedDeposit = (int) round(((int) $booking->tong_thanh_toan * (int) $booking->phan_tram_coc) / 100);
                if ($amount !== $expectedDeposit || (int) round((float) $payload['order']['order_amount']) !== $expectedDeposit) {
                    $status = 'sai_so_tien';
                }
            }

            $transaction = SePayTransaction::query()->firstOrCreate(
                ['ma_giao_dich' => $transactionId],
                [
                    'don_dat_can_id' => $booking?->id,
                    'ma_don_sepay' => $payload['order']['id'] ?? null,
                    'loai_thong_bao' => $notificationType,
                    'trang_thai' => $status,
                    'so_tien' => $amount,
                    'tien_te' => $currency,
                    'payload' => $payload,
                ]
            );

            if (! $transaction->wasRecentlyCreated) {
                return ['duplicate' => true, 'status' => $transaction->trang_thai];
            }

            $shouldNotify = false;
            if ($status === 'da_thanh_toan') {
                $shouldNotify = (int) $booking->tien_da_coc <= 0;
                $booking->update([
                    'tien_da_coc' => $amount,
                    'phuong_thuc_thanh_toan' => 'SePay',
                    'trang_thai' => 'da_xac_nhan',
                ]);
            } elseif ($status === 'giao_dich_that_bai' && $booking && in_array($booking->trang_thai, ['cho_thanh_toan', 'cho_xac_nhan', 'pending'], true)) {
                if ($booking->hold_token) {
                    RoomHold::query()->where('hold_token', $booking->hold_token)->delete();
                }
                $booking->update(['trang_thai' => 'thanh_toan_that_bai']);
            } else {
                Log::warning('SePay IPN was acknowledged without updating a booking.', [
                    'booking_code' => $bookingCode,
                    'transaction_id' => $transactionId,
                    'status' => $status,
                ]);
            }

            return ['duplicate' => false, 'status' => $status, 'shouldNotify' => $shouldNotify, 'booking' => $booking?->fresh()];
        });

        if ($result['shouldNotify'] ?? false) {
            $booking = $result['booking'];
            $this->notifications->confirmationAfterResponse(
                $booking,
                $this->notifications->consumeGeneratedPassword($booking)
            );
        }

        return response()->json([
            'success' => true,
            'message' => $result['duplicate'] ? 'Notification already processed.' : 'Notification received.',
            'status' => $result['status'],
        ]);
    }
}
