<?php

namespace Tests\Feature;

use App\Models\Booking;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SePayCheckoutTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'services.sepay.merchant_id' => 'SP-TEST-123',
            'services.sepay.secret_key' => 'sandbox-secret',
            'services.sepay.environment' => 'sandbox',
            'services.sepay.success_url' => 'http://localhost:5173/payment/result?status=success',
            'services.sepay.error_url' => 'http://localhost:5173/payment/result?status=error',
            'services.sepay.cancel_url' => 'http://localhost:5173/payment/result?status=cancelled',
        ]);
    }

    public function test_it_generates_a_signed_sandbox_bank_transfer_checkout(): void
    {
        $booking = $this->booking();

        $response = $this->postJson('/api/v1/payments/sepay/checkout', [
            'booking_code' => $booking->ma_don,
            'customer_email' => $booking->email_khach,
            'payment_method' => 'BANK_TRANSFER',
        ])->assertOk()
            ->assertJsonPath('data.checkout_url', 'https://pay-sandbox.sepay.vn/v1/checkout/init')
            ->assertJsonPath('data.fields.order_amount', '300000')
            ->assertJsonPath('data.fields.order_invoice_number', 'HM-SEPAY-CHECKOUT')
            ->assertJsonPath('data.fields.payment_method', 'BANK_TRANSFER');

        $fields = $response->json('data.fields');
        $signedFields = [
            'order_amount', 'merchant', 'currency', 'operation',
            'order_description', 'order_invoice_number', 'customer_id',
            'payment_method', 'success_url', 'error_url', 'cancel_url',
        ];
        $signedString = collect($signedFields)
            ->map(fn (string $field) => $field.'='.$fields[$field])
            ->implode(',');

        $this->assertSame(
            base64_encode(hash_hmac('sha256', $signedString, 'sandbox-secret', true)),
            $fields['signature']
        );
    }

    public function test_it_does_not_expose_a_booking_to_a_different_email(): void
    {
        $booking = $this->booking();

        $this->postJson('/api/v1/payments/sepay/checkout', [
            'booking_code' => $booking->ma_don,
            'customer_email' => 'attacker@example.com',
        ])->assertNotFound();
    }

    public function test_it_returns_to_the_allowed_frontend_origin_that_started_checkout(): void
    {
        $booking = $this->booking();

        $response = $this->withHeader('Origin', 'http://127.0.0.1:5173')
            ->postJson('/api/v1/payments/sepay/checkout', [
                'booking_code' => $booking->ma_don,
                'customer_email' => $booking->email_khach,
                'payment_method' => 'BANK_TRANSFER',
            ])
            ->assertOk();

        $response->assertJsonPath(
            'data.fields.success_url',
            'http://127.0.0.1:5173/payment/result?status=success&booking=HM-SEPAY-CHECKOUT'
        );
    }

    public function test_it_ignores_an_untrusted_frontend_origin(): void
    {
        $booking = $this->booking();

        $response = $this->withHeader('Origin', 'https://attacker.example')
            ->postJson('/api/v1/payments/sepay/checkout', [
                'booking_code' => $booking->ma_don,
                'customer_email' => $booking->email_khach,
            ])
            ->assertOk();

        $response->assertJsonPath(
            'data.fields.success_url',
            'http://localhost:5173/payment/result?status=success&booking=HM-SEPAY-CHECKOUT'
        );
    }

    private function booking(): Booking
    {
        return Booking::query()->create([
            'ma_don' => 'HM-SEPAY-CHECKOUT',
            'ho_ten_khach' => 'SePay Checkout',
            'email_khach' => 'checkout@example.com',
            'so_dien_thoai_khach' => '0900000000',
            'ngay_nhan' => '2026-09-01',
            'ngay_tra' => '2026-09-02',
            'so_dem' => 1,
            'so_khach' => 2,
            'tong_thanh_toan' => 1000000,
            'phan_tram_coc' => 30,
            'tien_da_coc' => 0,
            'trang_thai' => 'cho_thanh_toan',
        ]);
    }
}
