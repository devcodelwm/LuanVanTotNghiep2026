<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\SePayTransaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SePayReconcileTest extends TestCase
{
    use RefreshDatabase;

    public function test_success_return_reconciles_captured_order_when_ipn_cannot_reach_localhost(): void
    {
        $this->seed();
        config()->set('services.sepay.merchant_id', 'SP-TEST');
        config()->set('services.sepay.secret_key', 'test-secret');
        config()->set('services.sepay.environment', 'sandbox');

        $user = User::query()->where('email', 'user@homer.com')->firstOrFail();
        $booking = Booking::query()->create([
            'ma_don' => 'HM-RECONCILE-001',
            'nguoi_dung_id' => $user->id,
            'ho_ten_khach' => $user->ho_ten,
            'email_khach' => $user->email,
            'so_dien_thoai_khach' => '0900000000',
            'ngay_nhan' => '2026-09-20',
            'ngay_tra' => '2026-09-21',
            'so_dem' => 1,
            'so_khach' => 2,
            'tong_tien_goc' => 925926,
            'thue_vat' => 74074,
            'tong_thanh_toan' => 1000000,
            'phan_tram_coc' => 30,
            'tien_da_coc' => 0,
            'trang_thai' => 'cho_thanh_toan',
            'thoi_gian_dat' => now(),
        ]);

        Http::fake([
            'https://pgapi-sandbox.sepay.vn/v1/order*' => Http::response(['data' => [[
                'id' => 'order-record-1',
                'order_id' => 'SEPAY-ORDER-001',
                'order_invoice_number' => $booking->ma_don,
                'order_status' => 'CAPTURED',
                'order_amount' => '300000.00',
                'order_currency' => 'VND',
            ]]], 200),
        ]);

        $payload = [
            'booking_code' => $booking->ma_don,
            'customer_email' => $user->email,
        ];

        $this->postJson('/api/v1/payments/sepay/reconcile', $payload)
            ->assertOk()
            ->assertJsonPath('data.paid', true)
            ->assertJsonPath('data.depositPaid', 300000);

        $this->assertDatabaseHas('don_dat_can', [
            'id' => $booking->id,
            'tien_da_coc' => 300000,
            'phuong_thuc_thanh_toan' => 'SePay',
            'trang_thai' => 'da_xac_nhan',
        ]);
        $this->assertSame(1, SePayTransaction::query()->where('don_dat_can_id', $booking->id)->count());

        $this->postJson('/api/v1/payments/sepay/reconcile', $payload)
            ->assertOk()
            ->assertJsonPath('data.depositPaid', 300000);
        $this->assertSame(1, SePayTransaction::query()->where('don_dat_can_id', $booking->id)->count());
    }
}
