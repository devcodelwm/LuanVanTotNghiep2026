<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\SePayTransaction;
use App\Services\BookingNotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class SePayReconcileController extends Controller
{
    public function __construct(private readonly BookingNotificationService $notifications) {}

    public function __invoke(Request $request): JsonResponse
    {
        $data = $request->validate([
            'booking_code' => ['required', 'string', 'max:30'],
            'customer_email' => ['required', 'email', 'max:191'],
        ]);

        $merchantId = trim((string) config('services.sepay.merchant_id'));
        $secretKey = trim((string) config('services.sepay.secret_key'));
        abort_if($merchantId === '' || $secretKey === '', 503, 'SePay is not configured.');

        $booking = Booking::query()
            ->where('ma_don', trim($data['booking_code']))
            ->whereRaw('LOWER(email_khach) = ?', [Str::lower(trim($data['customer_email']))])
            ->firstOrFail();

        if ((int) $booking->tien_da_coc > 0) {
            return $this->paidResponse($booking);
        }

        if ($booking->trang_thai === 'het_han_thanh_toan') {
            return response()->json([
                'data' => ['paid' => false, 'status' => 'expired'],
                'message' => 'Booking payment window has expired.',
            ], 409);
        }

        $isProduction = Str::lower((string) config('services.sepay.environment', 'sandbox')) === 'production';
        $baseUrl = $isProduction
            ? 'https://pgapi.sepay.vn'
            : 'https://pgapi-sandbox.sepay.vn';

        try {
            $response = Http::withBasicAuth($merchantId, $secretKey)
                ->acceptJson()
                ->withOptions(['verify' => (bool) config('services.sepay.verify_tls', true)])
                ->timeout(10)
                ->retry(2, 250)
                ->get($baseUrl.'/v1/order', [
                    'q' => $booking->ma_don,
                    'order_status' => 'CAPTURED',
                    'per_page' => 20,
                    'page' => 1,
                ]);
        } catch (\Throwable) {
            return response()->json([
                'data' => ['paid' => false, 'status' => 'checking'],
                'message' => 'Chưa thể kết nối tới SePay để đối chiếu giao dịch.',
            ], 202);
        }

        if (! $response->successful()) {
            return response()->json([
                'data' => ['paid' => false, 'status' => 'checking'],
                'message' => 'Chưa thể đối chiếu giao dịch với SePay.',
            ], 202);
        }

        $expectedDeposit = (int) round(((int) $booking->tong_thanh_toan * (int) $booking->phan_tram_coc) / 100);
        $order = collect($response->json('data', []))->first(function ($item) use ($booking, $expectedDeposit): bool {
            return is_array($item)
                && trim((string) ($item['order_invoice_number'] ?? '')) === $booking->ma_don
                && strtoupper((string) ($item['order_status'] ?? '')) === 'CAPTURED'
                && strtoupper((string) ($item['order_currency'] ?? '')) === 'VND'
                && (int) round((float) ($item['order_amount'] ?? 0)) === $expectedDeposit;
        });

        if (! $order) {
            return response()->json([
                'data' => ['paid' => false, 'status' => 'checking'],
                'message' => 'SePay chưa ghi nhận giao dịch hoàn tất.',
            ], 202);
        }

        [$booking, $shouldNotify] = DB::transaction(function () use ($booking, $order, $expectedDeposit): array {
            $lockedBooking = Booking::query()->lockForUpdate()->findOrFail($booking->id);
            $shouldNotify = false;
            if ((int) $lockedBooking->tien_da_coc <= 0) {
                $shouldNotify = true;
                $sePayOrderId = (string) ($order['order_id'] ?? $order['id'] ?? $lockedBooking->ma_don);
                SePayTransaction::query()->firstOrCreate([
                    'ma_giao_dich' => 'RECONCILE-'.$sePayOrderId,
                ], [
                    'don_dat_can_id' => $lockedBooking->id,
                    'ma_don_sepay' => $sePayOrderId,
                    'loai_thong_bao' => 'ORDER_RECONCILED',
                    'trang_thai' => 'da_thanh_toan',
                    'so_tien' => $expectedDeposit,
                    'tien_te' => 'VND',
                    'payload' => ['source' => 'sepay_order_api', 'order' => $order],
                ]);

                $lockedBooking->update([
                    'tien_da_coc' => $expectedDeposit,
                    'phuong_thuc_thanh_toan' => 'SePay',
                    'trang_thai' => 'da_xac_nhan',
                ]);
            }

            return [$lockedBooking->fresh(), $shouldNotify];
        });

        if ($shouldNotify) {
            $this->notifications->confirmationAfterResponse(
                $booking,
                $this->notifications->consumeGeneratedPassword($booking)
            );
        }

        return $this->paidResponse($booking);
    }

    private function paidResponse(Booking $booking): JsonResponse
    {
        return response()->json(['data' => [
            'paid' => true,
            'status' => 'paid',
            'bookingCode' => $booking->ma_don,
            'depositPaid' => (int) $booking->tien_da_coc,
            'depositPct' => (int) $booking->phan_tram_coc,
        ]]);
    }
}
