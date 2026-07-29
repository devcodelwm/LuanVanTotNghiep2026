<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class SePayCheckoutController extends Controller
{
    private const SIGNED_FIELDS = [
        'order_amount',
        'merchant',
        'currency',
        'operation',
        'order_description',
        'order_invoice_number',
        'customer_id',
        'payment_method',
        'success_url',
        'error_url',
        'cancel_url',
    ];

    public function __invoke(Request $request): JsonResponse
    {
        $data = $request->validate([
            'booking_code' => ['required', 'string', 'max:30'],
            'customer_email' => ['required', 'email', 'max:191'],
            'payment_method' => ['nullable', Rule::in(['BANK_TRANSFER'])],
        ]);

        $merchantId = trim((string) config('services.sepay.merchant_id'));
        $secretKey = trim((string) config('services.sepay.secret_key'));
        abort_if($merchantId === '' || $secretKey === '', 503, 'SePay is not configured.');

        $booking = Booking::query()
            ->where('ma_don', trim($data['booking_code']))
            ->whereRaw('LOWER(email_khach) = ?', [Str::lower(trim($data['customer_email']))])
            ->firstOrFail();

        abort_if((int) $booking->tien_da_coc > 0, 409, 'Booking deposit has already been paid.');

        $depositAmount = (int) round(((int) $booking->tong_thanh_toan * (int) $booking->phan_tram_coc) / 100);
        abort_if($depositAmount <= 0, 422, 'Booking deposit amount must be greater than zero.');

        $fields = [
            'order_amount' => (string) $depositAmount,
            'merchant' => $merchantId,
            'currency' => 'VND',
            'operation' => 'PURCHASE',
            'order_description' => 'Dat coc don '.$booking->ma_don,
            'order_invoice_number' => $booking->ma_don,
            'customer_id' => (string) ($booking->nguoi_dung_id ?: $booking->email_khach),
            'payment_method' => $data['payment_method'] ?? 'BANK_TRANSFER',
            'success_url' => $this->returnUrl($request, 'success_url', $booking->ma_don),
            'error_url' => $this->returnUrl($request, 'error_url', $booking->ma_don),
            'cancel_url' => $this->returnUrl($request, 'cancel_url', $booking->ma_don),
        ];
        $fields['signature'] = $this->signature($fields, $secretKey);

        $environment = Str::lower((string) config('services.sepay.environment', 'sandbox'));

        return response()->json([
            'data' => [
                'checkout_url' => $environment === 'production'
                    ? 'https://pay.sepay.vn/v1/checkout/init'
                    : 'https://pay-sandbox.sepay.vn/v1/checkout/init',
                'method' => 'POST',
                'fields' => $fields,
            ],
        ]);
    }

    private function signature(array $fields, string $secretKey): string
    {
        $signed = [];
        foreach (self::SIGNED_FIELDS as $field) {
            if (array_key_exists($field, $fields)) {
                $signed[] = $field.'='.$fields[$field];
            }
        }

        return base64_encode(hash_hmac('sha256', implode(',', $signed), $secretKey, true));
    }

    private function returnUrl(Request $request, string $key, string $bookingCode): string
    {
        $url = (string) config("services.sepay.{$key}");
        $origin = rtrim((string) $request->headers->get('Origin'), '/');
        $allowedOrigins = array_map(
            fn (string $allowedOrigin): string => rtrim(trim($allowedOrigin), '/'),
            (array) config('cors.allowed_origins', [])
        );

        if ($origin !== '' && in_array($origin, $allowedOrigins, true)) {
            $path = (string) parse_url($url, PHP_URL_PATH);
            $query = (string) parse_url($url, PHP_URL_QUERY);
            $url = $origin.($path !== '' ? $path : '/payment/result');
            if ($query !== '') {
                $url .= '?'.$query;
            }
        }

        $separator = str_contains($url, '?') ? '&' : '?';

        return $url.$separator.http_build_query(['booking' => $bookingCode]);
    }
}
