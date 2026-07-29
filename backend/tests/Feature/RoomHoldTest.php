<?php

namespace Tests\Feature;

use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class RoomHoldTest extends TestCase
{
    use RefreshDatabase;

    public function test_room_hold_is_visible_to_other_visitors_but_not_its_owner(): void
    {
        $this->seed();
        $token = 'f88aa291-6298-47de-a508-c876820d79e1';

        $this->postJson('/api/v1/room-holds', [
            'unitIds' => [1],
            'checkIn' => '2026-09-01',
            'checkOut' => '2026-09-03',
            'holdToken' => $token,
        ])
            ->assertCreated()
            ->assertJsonPath('data.holdToken', $token)
            ->assertJsonPath('data.expiresInMinutes', 10);

        $this->postJson('/api/v1/availability', [
            'unitIds' => [1],
            'checkIn' => '2026-09-01',
            'checkOut' => '2026-09-03',
        ])->assertOk()->assertJsonPath('data.1.status', 'held');

        $this->postJson('/api/v1/availability', [
            'unitIds' => [1],
            'checkIn' => '2026-09-01',
            'checkOut' => '2026-09-03',
            'holdToken' => $token,
        ])->assertOk()->assertJsonPath('data.1.status', 'available');
    }

    public function test_hold_owner_can_book_and_the_hold_is_released(): void
    {
        $this->seed();
        Mail::fake();
        $token = '0679f32b-da8a-4f74-822a-29ddb3548bda';

        $this->postJson('/api/v1/room-holds', [
            'unitIds' => [1],
            'checkIn' => '2026-09-04',
            'checkOut' => '2026-09-05',
            'holdToken' => $token,
        ])->assertCreated();

        $this->postJson('/api/v1/bookings', [
            'booking' => $this->bookingPayload('HM-HOLD-OWNER', 'hold-owner@example.com', '2026-09-04', '2026-09-05') + [
                'holdToken' => $token,
            ],
        ])->assertCreated();

        $this->assertDatabaseMissing('giu_can_tam', ['hold_token' => $token]);
    }

    public function test_backend_rejects_a_second_overlapping_booking(): void
    {
        $this->seed();
        Mail::fake();

        $this->postJson('/api/v1/bookings', [
            'booking' => $this->bookingPayload('HM-CONFLICT-FIRST', 'first@example.com', '2026-09-06', '2026-09-08'),
        ])->assertCreated();

        $this->postJson('/api/v1/bookings', [
            'booking' => $this->bookingPayload('HM-CONFLICT-SECOND', 'second@example.com', '2026-09-07', '2026-09-09'),
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['booking', 'unavailableUnitId', 'availabilityStatus']);

        $this->assertDatabaseMissing('don_dat_can', ['ma_don' => 'HM-CONFLICT-SECOND']);
    }

    public function test_calendar_exposes_occupied_ranges_without_customer_details(): void
    {
        $this->seed();
        Mail::fake();

        $this->postJson('/api/v1/bookings', [
            'booking' => $this->bookingPayload('HM-CALENDAR-BUSY', 'calendar@example.com', '2026-09-10', '2026-09-12'),
        ])->assertCreated();

        $response = $this->postJson('/api/v1/availability/calendar', [
            'unitId' => 1,
            'from' => '2026-09-01',
            'to' => '2026-10-01',
        ])->assertOk()
            ->assertJsonFragment(['start' => '2026-09-10', 'end' => '2026-09-12']);

        $response->assertJsonMissing(['email' => 'calendar@example.com']);
        $response->assertJsonMissing(['bookingCode' => 'HM-CALENDAR-BUSY']);
    }

    public function test_unpaid_booking_expires_after_ten_minutes_and_releases_the_room(): void
    {
        Carbon::setTestNow('2026-09-01 08:00:00');

        try {
            $this->seed();
            Mail::fake();

            $payload = array_merge(
                $this->bookingPayload('HM-PAYMENT-EXPIRES', 'expires@example.com', '2026-09-20', '2026-09-21'),
                ['depositPaid' => 0, 'status' => 'Chờ thanh toán']
            );

            $this->postJson('/api/v1/bookings', ['booking' => $payload])
                ->assertCreated()
                ->assertJsonPath('data.status', 'Đã xác nhận');

            Carbon::setTestNow('2026-09-01 08:11:00');

            $this->postJson('/api/v1/availability', [
                'unitIds' => [1],
                'checkIn' => '2026-09-20',
                'checkOut' => '2026-09-21',
            ])->assertOk()->assertJsonPath('data.1.status', 'available');

            $this->assertDatabaseHas('don_dat_can', [
                'ma_don' => 'HM-PAYMENT-EXPIRES',
                'trang_thai' => 'thanh_toan_that_bai',
            ]);
        } finally {
            Carbon::setTestNow();
        }
    }

    private function bookingPayload(string $code, string $email, string $checkIn, string $checkOut): array
    {
        return [
            'code' => $code,
            'customerName' => 'Hold test',
            'customerEmail' => $email,
            'customerPhone' => '0900000000',
            'checkIn' => $checkIn,
            'checkOut' => $checkOut,
            'subtotal' => 2500000,
            'totalPrice' => 2700000,
            'depositPaid' => 810000,
            'chi_tiet_don_dat' => [[
                'can_homestay_id' => 1,
                'so_dem' => 1,
                'don_gia' => 2500000,
                'thanh_tien' => 2500000,
            ]],
        ];
    }
}
