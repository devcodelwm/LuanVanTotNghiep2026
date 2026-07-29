<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\HomestayUnit;
use App\Models\Review;
use App\Models\User;
use App\Services\BookingNotificationService;
use App\Services\IdentityService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Mockery;
use Tests\TestCase;

class HomestayApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_homestay_listings_are_returned_from_nf3_tables(): void
    {
        $this->seed();

        $response = $this->getJson('/api/v1/homestay');

        $response
            ->assertOk()
            ->assertJsonCount(8, 'data')
            ->assertJsonPath('data.0.ten_can', 'VILLA-A1')
            ->assertJsonPath('data.0.loai_homestay_id', 1)
            ->assertJsonPath('data.0.price', 2500000)
            ->assertJsonStructure([
                'data' => [
                    '*' => [
                        'id',
                        'canId',
                        'ten_can',
                        'ten_loai',
                        'name',
                        'image',
                        'images',
                        'rating',
                        'reviewCount',
                        'amenities',
                    ],
                ],
            ]);
    }

    public function test_homestay_listing_returns_average_of_visible_reviews(): void
    {
        $this->seed();
        $unit = HomestayUnit::query()->findOrFail(1);

        foreach ([[5, false], [3, false], [1, true]] as [$stars, $locked]) {
            $review = Review::query()->create([
                'can_homestay_id' => $unit->id,
                'so_sao' => $stars,
                'noi_dung' => 'Danh gia kiem thu',
                'bi_khoa' => $locked,
                'vi_pham' => false,
            ]);
            $unit->reviews()->attach($review->id);
        }

        $this->getJson('/api/v1/homestay')
            ->assertOk()
            ->assertJsonPath('data.0.rating', 4)
            ->assertJsonPath('data.0.reviewCount', 2);
    }

    public function test_price_endpoint_returns_weekend_surcharge_and_vat(): void
    {
        $this->seed();

        $response = $this->getJson('/api/v1/tinh-gia?loai_homestay_id=1&check_in=2026-07-31&check_out=2026-08-01&so_luong=1');

        $response
            ->assertOk()
            ->assertJsonPath('data.nights', 1)
            ->assertJsonPath('data.baseTotal', 2500000)
            ->assertJsonPath('data.weekendSurchargeTotal', 500000)
            ->assertJsonPath('data.vatAmount', 240000)
            ->assertJsonPath('data.grandTotal', 3240000);
    }

    public function test_create_booking_saves_booking_and_triggers_confirmation_mail(): void
    {
        $this->seed();
        Mail::fake();

        $this->withHomerUser('user@homer.com')
            ->postJson('/api/v1/bookings', [
                'email' => 'user@homer.com',
                'booking' => [
                    'code' => 'HM-TEST-MAIL',
                    'customerName' => 'Khach test',
                    'customerEmail' => 'user@homer.com',
                    'customerPhone' => '0900000000',
                    'checkIn' => '2026-08-01',
                    'checkOut' => '2026-08-03',
                    'nights' => 2,
                    'guests' => 3,
                    'subtotal' => 5000000,
                    'totalPrice' => 5000000,
                    'depositPaid' => 1500000,
                    'paymentMethod' => 'cash',
                    'chi_tiet_don_dat' => [
                        [
                            'can_homestay_id' => 1,
                            'so_dem' => 2,
                            'don_gia' => 2500000,
                            'thanh_tien' => 5000000,
                        ],
                    ],
                ],
            ])
            ->assertCreated()
            ->assertJsonPath('data.code', 'HM-TEST-MAIL')
            ->assertJsonPath('data.customerEmail', 'user@homer.com')
            ->assertJsonCount(1, 'data.chi_tiet_don_dat');

        $this->assertDatabaseHas('don_dat_can', [
            'ma_don' => 'HM-TEST-MAIL',
            'email_khach' => 'user@homer.com',
        ]);
    }

    public function test_guest_can_book_and_gets_a_new_account_with_a_random_password(): void
    {
        $this->seed();
        Mail::fake();

        $this->postJson('/api/v1/bookings', [
            'booking' => [
                'code' => 'HM-GUEST-ACCOUNT',
                'customerName' => 'Guest account',
                'customerEmail' => 'new-guest@example.com',
                'customerPhone' => '0912345678',
                'checkIn' => '2026-08-10',
                'checkOut' => '2026-08-11',
                'nights' => 1,
                'guests' => 2,
                'subtotal' => 2500000,
                'totalPrice' => 2700000,
                'depositPaid' => 810000,
                'chi_tiet_don_dat' => [
                    [
                        'can_homestay_id' => 1,
                        'so_dem' => 1,
                        'don_gia' => 2500000,
                        'thanh_tien' => 2500000,
                    ],
                ],
            ],
        ])
            ->assertCreated()
            ->assertJsonPath('accountCreated', true)
            ->assertJsonPath('data.customerEmail', 'new-guest@example.com');

        $user = User::query()->where('email', 'new-guest@example.com')->firstOrFail();

        $this->assertSame('Guest account', $user->ho_ten);
        $this->assertFalse(Hash::check('123456', $user->mat_khau));
        $this->assertDatabaseHas('don_dat_can', [
            'ma_don' => 'HM-GUEST-ACCOUNT',
            'nguoi_dung_id' => $user->id,
        ]);
    }

    public function test_guest_booking_does_not_replace_an_existing_account_password(): void
    {
        $this->seed();
        Mail::fake();

        $user = User::query()->where('email', 'user@homer.com')->firstOrFail();
        $passwordHash = $user->mat_khau;

        $this->postJson('/api/v1/bookings', [
            'booking' => [
                'code' => 'HM-EXISTING-ACCOUNT',
                'customerName' => 'Existing user',
                'customerEmail' => 'user@homer.com',
                'customerPhone' => '0900000000',
                'checkIn' => '2026-08-12',
                'checkOut' => '2026-08-13',
                'nights' => 1,
                'guests' => 1,
                'subtotal' => 2500000,
                'totalPrice' => 2700000,
                'depositPaid' => 810000,
                'chi_tiet_don_dat' => [
                    [
                        'can_homestay_id' => 1,
                        'so_dem' => 1,
                        'don_gia' => 2500000,
                        'thanh_tien' => 2500000,
                    ],
                ],
            ],
        ])
            ->assertCreated()
            ->assertJsonPath('accountCreated', false);

        $this->assertSame($passwordHash, $user->fresh()->mat_khau);
    }

    public function test_onsite_booking_creates_account_with_random_password(): void
    {
        $this->seed();
        Mail::fake();

        $this->withHomerUser('manager@homer.com')
            ->postJson('/api/v1/bookings', [
                'booking' => [
                    'code' => 'HM-ONSITE-NEW-ACCOUNT',
                    'customerName' => 'Onsite guest',
                    'customerEmail' => 'onsite-new@example.com',
                    'customerPhone' => '0922222222',
                    'checkIn' => '2026-08-14',
                    'checkOut' => '2026-08-15',
                    'subtotal' => 2500000,
                    'totalPrice' => 2700000,
                    'depositPaid' => 810000,
                    'is_onsite' => true,
                    'chi_tiet_don_dat' => [
                        [
                            'can_homestay_id' => 1,
                            'so_dem' => 1,
                            'don_gia' => 2500000,
                            'thanh_tien' => 2500000,
                        ],
                    ],
                ],
            ])
            ->assertCreated()
            ->assertJsonPath('accountCreated', true)
            ->assertJsonPath('data.is_onsite', true);

        $user = User::query()->where('email', 'onsite-new@example.com')->firstOrFail();

        $this->assertFalse(Hash::check('123456', $user->mat_khau));
        $this->assertDatabaseHas('don_dat_can', [
            'ma_don' => 'HM-ONSITE-NEW-ACCOUNT',
            'nguoi_dung_id' => $user->id,
            'dat_tai_quay' => true,
        ]);
    }

    public function test_onsite_booking_keeps_existing_account_password(): void
    {
        $this->seed();
        Mail::fake();

        $user = User::query()->where('email', 'user@homer.com')->firstOrFail();
        $passwordHash = $user->mat_khau;

        $this->withHomerUser('manager@homer.com')
            ->postJson('/api/v1/bookings', [
                'booking' => [
                    'code' => 'HM-ONSITE-EXISTING',
                    'customerName' => 'Existing onsite guest',
                    'customerEmail' => 'user@homer.com',
                    'customerPhone' => '0900000000',
                    'checkIn' => '2026-08-16',
                    'checkOut' => '2026-08-17',
                    'subtotal' => 2500000,
                    'totalPrice' => 2700000,
                    'depositPaid' => 810000,
                    'is_onsite' => true,
                    'chi_tiet_don_dat' => [
                        [
                            'can_homestay_id' => 1,
                            'so_dem' => 1,
                            'don_gia' => 2500000,
                            'thanh_tien' => 2500000,
                        ],
                    ],
                ],
            ])
            ->assertCreated()
            ->assertJsonPath('accountCreated', false)
            ->assertJsonPath('data.is_onsite', true);

        $this->assertSame($passwordHash, $user->fresh()->mat_khau);
    }

    public function test_repeated_onsite_request_only_creates_one_booking(): void
    {
        $this->seed();
        Mail::fake();

        $requestId = '6de0af9b-1583-4d69-b01b-e98b5be4aa48';
        $booking = [
            'code' => 'HM-ONSITE-IDEMPOTENT',
            'requestId' => $requestId,
            'customerName' => 'Idempotent guest',
            'customerEmail' => 'idempotent@example.com',
            'customerPhone' => '0933333333',
            'checkIn' => '2026-08-18',
            'checkOut' => '2026-08-19',
            'subtotal' => 2500000,
            'totalPrice' => 2700000,
            'depositPaid' => 810000,
            'is_onsite' => true,
            'chi_tiet_don_dat' => [
                [
                    'can_homestay_id' => 1,
                    'so_dem' => 1,
                    'don_gia' => 2500000,
                    'thanh_tien' => 2500000,
                ],
            ],
        ];

        $this->withHomerUser('manager@homer.com')
            ->postJson('/api/v1/bookings', ['booking' => $booking])
            ->assertCreated()
            ->assertJsonPath('duplicate', false)
            ->assertJsonPath('data.code', 'HM-ONSITE-IDEMPOTENT');

        $booking['code'] = 'HM-SHOULD-NOT-BE-CREATED';

        $this->withHomerUser('manager@homer.com')
            ->postJson('/api/v1/bookings', ['booking' => $booking])
            ->assertOk()
            ->assertJsonPath('duplicate', true)
            ->assertJsonPath('data.code', 'HM-ONSITE-IDEMPOTENT');

        $this->assertDatabaseCount('don_dat_can', 1);
        $this->assertDatabaseMissing('don_dat_can', ['ma_don' => 'HM-SHOULD-NOT-BE-CREATED']);
    }

    public function test_cancelled_booking_update_saves_and_triggers_cancellation_mail(): void
    {
        $this->seed();
        Mail::fake();

        $this->withHomerUser('user@homer.com')
            ->postJson('/api/v1/bookings', [
                'email' => 'user@homer.com',
                'booking' => [
                    'code' => 'HM-CANCEL-MAIL',
                    'customerName' => 'Khach huy',
                    'customerEmail' => 'user@homer.com',
                    'customerPhone' => '0900000001',
                    'checkIn' => '2026-08-05',
                    'checkOut' => '2026-08-06',
                    'nights' => 1,
                    'guests' => 2,
                    'subtotal' => 2500000,
                    'totalPrice' => 2700000,
                    'depositPaid' => 810000,
                    'paymentMethod' => 'card',
                    'status' => 'Đã xác nhận',
                    'chi_tiet_don_dat' => [
                        [
                            'can_homestay_id' => 1,
                            'so_dem' => 1,
                            'don_gia' => 2500000,
                            'thanh_tien' => 2500000,
                        ],
                    ],
                ],
            ])
            ->assertCreated();

        $this->mock(BookingNotificationService::class)
            ->shouldReceive('cancellationAfterResponse')
            ->once()
            ->with(Mockery::on(fn (Booking $booking): bool => $booking->trang_thai === 'Đã hủy (Hoàn cọc)'));

        $this->withHomerUser('user@homer.com')
            ->putJson('/api/v1/bookings', [
                'email' => 'user@homer.com',
                'bookings' => [
                    [
                        'code' => 'HM-CANCEL-MAIL',
                        'customerName' => 'Khach huy',
                        'customerEmail' => 'user@homer.com',
                        'customerPhone' => '0900000001',
                        'checkIn' => '2026-08-05',
                        'checkOut' => '2026-08-06',
                        'nights' => 1,
                        'guests' => 2,
                        'subtotal' => 2500000,
                        'totalPrice' => 2700000,
                        'depositPaid' => 810000,
                        'paymentMethod' => 'card',
                        'status' => 'Đang yêu cầu hủy đơn',
                        'cancelTargetStatus' => 'Đã hủy (Hoàn cọc)',
                        'cancelRefundEligible' => true,
                        'cancelRefundAmount' => 810000,
                        'chi_tiet_don_dat' => [
                            [
                                'can_homestay_id' => 1,
                                'so_dem' => 1,
                                'don_gia' => 2500000,
                                'thanh_tien' => 2500000,
                            ],
                        ],
                    ],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('data.0.status', 'Đang yêu cầu hủy đơn');

        $this->withHomerUser('manager@homer.com')
            ->putJson('/api/v1/bookings', [
                'email' => 'user@homer.com',
                'bookings' => [
                    [
                        'code' => 'HM-CANCEL-MAIL',
                        'customerName' => 'Khach huy',
                        'customerEmail' => 'user@homer.com',
                        'customerPhone' => '0900000001',
                        'checkIn' => '2026-08-05',
                        'checkOut' => '2026-08-06',
                        'nights' => 1,
                        'guests' => 2,
                        'subtotal' => 2500000,
                        'totalPrice' => 2700000,
                        'depositPaid' => 810000,
                        'paymentMethod' => 'card',
                        'status' => 'Đã hủy (Hoàn cọc)',
                        'refundInfo' => 'Đã hoàn trả toàn bộ tiền cọc do quản lý chủ động hủy đơn',
                        'cancelRefundEligible' => true,
                        'cancelRefundAmount' => 810000,
                        'chi_tiet_don_dat' => [
                            [
                                'can_homestay_id' => 1,
                                'so_dem' => 1,
                                'don_gia' => 2500000,
                                'thanh_tien' => 2500000,
                            ],
                        ],
                    ],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('data.0.code', 'HM-CANCEL-MAIL');

        $this->assertDatabaseHas('don_dat_can', [
            'ma_don' => 'HM-CANCEL-MAIL',
            'email_khach' => 'user@homer.com',
            'trang_thai' => 'Đã hủy (Hoàn cọc)',
        ]);
    }

    private function withHomerUser(string $email): self
    {
        $user = User::query()->where('email', $email)->firstOrFail();
        $cookieValue = app(IdentityService::class)->authToken($user);

        return $this->withCredentials()->withUnencryptedCookie('homer_auth', $cookieValue);
    }
}
