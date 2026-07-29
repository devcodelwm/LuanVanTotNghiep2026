<?php

namespace Tests\Feature;

use App\Models\Booking;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SePayIpnTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.sepay.secret_key' => 'sandbox-secret']);
    }

    public function test_it_rejects_an_invalid_secret_key(): void
    {
        $this->postJson('/api/v1/payments/sepay/ipn', $this->payload(), [
            'X-Secret-Key' => 'wrong-secret',
        ])->assertUnauthorized();
    }

    public function test_it_confirms_the_booking_and_deduplicates_the_transaction(): void
    {
        $booking = $this->booking();
        $payload = $this->payload($booking->ma_don);

        $this->postJson('/api/v1/payments/sepay/ipn', $payload, [
            'X-Secret-Key' => 'sandbox-secret',
        ])->assertOk()->assertJsonPath('status', 'da_thanh_toan');

        $this->assertDatabaseHas('don_dat_can', [
            'id' => $booking->id,
            'tien_da_coc' => 300000,
            'phuong_thuc_thanh_toan' => 'SePay',
            'trang_thai' => 'da_xac_nhan',
        ]);

        $this->postJson('/api/v1/payments/sepay/ipn', $payload, [
            'X-Secret-Key' => 'sandbox-secret',
        ])->assertOk()->assertJsonPath('message', 'Notification already processed.');

        $this->assertDatabaseCount('giao_dich_sepay', 1);
    }

    public function test_it_acknowledges_but_does_not_confirm_an_incorrect_amount(): void
    {
        $booking = $this->booking();
        $payload = $this->payload($booking->ma_don);
        $payload['order']['order_amount'] = '299000.00';
        $payload['transaction']['transaction_amount'] = '299000';

        $this->postJson('/api/v1/payments/sepay/ipn', $payload, [
            'X-Secret-Key' => 'sandbox-secret',
        ])->assertOk()->assertJsonPath('status', 'sai_so_tien');

        $this->assertDatabaseHas('don_dat_can', [
            'id' => $booking->id,
            'tien_da_coc' => 0,
            'trang_thai' => 'cho_thanh_toan',
        ]);
    }

    private function booking(): Booking
    {
        return Booking::query()->create([
            'ma_don' => 'HM-SEPAY-001',
            'ho_ten_khach' => 'SePay Test',
            'email_khach' => 'sepay@example.com',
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

    private function payload(string $bookingCode = 'HM-SEPAY-001'): array
    {
        return [
            'timestamp' => 1784581200,
            'notification_type' => 'ORDER_PAID',
            'order' => [
                'id' => 'sepay-order-001',
                'order_invoice_number' => $bookingCode,
                'order_status' => 'CAPTURED',
                'order_currency' => 'VND',
                'order_amount' => '300000.00',
            ],
            'transaction' => [
                'transaction_id' => 'sepay-transaction-001',
                'transaction_status' => 'APPROVED',
                'transaction_amount' => '300000',
                'transaction_currency' => 'VND',
            ],
            'customer' => [],
        ];
    }
}
