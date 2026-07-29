<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\Review;
use App\Models\User;
use App\Services\IdentityService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PersonalDataAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_personal_data_endpoints_require_authentication(): void
    {
        $this->seed();

        $this->postJson('/api/v1/profile', ['email' => 'user@homer.com'])->assertUnauthorized();
        $this->getJson('/api/v1/favorites?email=user@homer.com')->assertUnauthorized();
        $this->getJson('/api/v1/cart?email=user@homer.com')->assertUnauthorized();
        $this->postJson('/api/v1/reviews', ['review' => []])->assertUnauthorized();
    }

    public function test_profile_email_from_client_cannot_select_another_user(): void
    {
        $this->seed();
        $user = User::query()->where('email', 'user@homer.com')->firstOrFail();
        $admin = User::query()->where('email', 'admin@homer.com')->firstOrFail();
        $adminName = $admin->ho_ten;

        $this->withHomerUser($user)
            ->postJson('/api/v1/profile', [
                'email' => $admin->email,
                'profile' => ['name' => 'Ten moi cua user', 'email' => $admin->email],
            ])
            ->assertOk()
            ->assertJsonPath('data.user.email', $user->email)
            ->assertJsonPath('data.profile.email', $user->email);

        $this->assertSame('Ten moi cua user', $user->fresh()->ho_ten);
        $this->assertSame($adminName, $admin->fresh()->ho_ten);
    }

    public function test_cart_and_favorites_always_belong_to_authenticated_user(): void
    {
        $this->seed();
        $user = User::query()->where('email', 'user@homer.com')->firstOrFail();
        $admin = User::query()->where('email', 'admin@homer.com')->firstOrFail();

        $this->withHomerUser($user)
            ->putJson('/api/v1/cart', [
                'email' => $admin->email,
                'cart' => [[
                    'can_homestay_id' => 1,
                    'checkIn' => '2026-09-01',
                    'checkOut' => '2026-09-02',
                ]],
            ])->assertOk();

        $this->withHomerUser($user)
            ->putJson('/api/v1/favorites', [
                'email' => $admin->email,
                'favorites' => ['1' => true],
            ])->assertOk();

        $this->assertDatabaseHas('len_lich', ['nguoi_dung_id' => $user->id]);
        $this->assertDatabaseMissing('len_lich', ['nguoi_dung_id' => $admin->id]);
        $this->assertDatabaseHas('yeu_thich_can', ['nguoi_dung_id' => $user->id, 'can_homestay_id' => 1]);
        $this->assertDatabaseMissing('yeu_thich_can', ['nguoi_dung_id' => $admin->id, 'can_homestay_id' => 1]);
    }

    public function test_user_cannot_review_another_users_booking(): void
    {
        $this->seed();
        $user = User::query()->where('email', 'user@homer.com')->firstOrFail();
        $admin = User::query()->where('email', 'admin@homer.com')->firstOrFail();
        $booking = $this->createBookingFor($admin, 'HM-ADMIN-REVIEW');

        $this->withHomerUser($user)
            ->postJson('/api/v1/reviews', ['review' => [
                'bookingCode' => $booking->ma_don,
                'stars' => 5,
                'comment' => 'Khong phai booking cua toi',
            ]])
            ->assertForbidden();

        $this->assertDatabaseCount('danh_gia', 0);
    }

    public function test_user_cannot_set_review_moderation_fields(): void
    {
        $this->seed();
        $user = User::query()->where('email', 'user@homer.com')->firstOrFail();
        $booking = $this->createBookingFor($user, 'HM-USER-REVIEW');

        $this->withHomerUser($user)
            ->postJson('/api/v1/reviews', ['review' => [
                'bookingCode' => $booking->ma_don,
                'email' => 'admin@homer.com',
                'stars' => 4,
                'comment' => 'Danh gia hop le',
                'locked' => true,
                'violation' => true,
            ]])
            ->assertCreated()
            ->assertJsonPath('data.email', $user->email)
            ->assertJsonPath('data.locked', false)
            ->assertJsonPath('data.violation', false);

        $review = Review::query()->firstOrFail();
        $this->assertSame($user->id, $review->nguoi_dung_id);
        $this->assertFalse($review->bi_khoa);
        $this->assertFalse($review->vi_pham);
    }

    public function test_locked_user_cookie_is_rejected_immediately(): void
    {
        $this->seed();
        $user = User::query()->where('email', 'user@homer.com')->firstOrFail();
        $request = $this->withHomerUser($user);
        $user->update(['bi_khoa' => true]);

        $request->getJson('/api/v1/auth/me')->assertUnauthorized();
        $request->getJson('/api/v1/cart')->assertUnauthorized();
        $request->getJson('/api/v1/bookings?email='.$user->email)->assertUnauthorized();
    }

    public function test_password_change_invalidates_the_previous_token(): void
    {
        $this->seed();
        $user = User::query()->where('email', 'user@homer.com')->firstOrFail();
        $identity = app(IdentityService::class);
        $oldToken = $identity->authToken($user);

        $this->withCredentials()
            ->withUnencryptedCookie('homer_auth', $oldToken)
            ->postJson('/api/v1/profile/password', [
                'email' => 'admin@homer.com',
                'oldPassword' => '123456',
                'newPassword' => 'new-password-123',
            ])
            ->assertOk()
            ->assertCookie('homer_auth');

        $user->refresh();
        $newToken = $identity->authToken($user);
        $this->assertNotSame($oldToken, $newToken);

        $this->withUnencryptedCookie('homer_auth', $oldToken)
            ->getJson('/api/v1/auth/me')
            ->assertUnauthorized();
        $this->withUnencryptedCookie('homer_auth', $newToken)
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', $user->email);
    }

    private function createBookingFor(User $user, string $code): Booking
    {
        return Booking::query()->create([
            'ma_don' => $code,
            'nguoi_dung_id' => $user->id,
            'ho_ten_khach' => $user->ho_ten,
            'email_khach' => $user->email,
            'so_dien_thoai_khach' => '0900000000',
            'ngay_nhan' => '2026-08-01',
            'ngay_tra' => '2026-08-02',
            'so_dem' => 1,
            'so_khach' => 1,
            'trang_thai' => 'hoan_thanh',
        ]);
    }

    private function withHomerUser(User $user): self
    {
        $cookieValue = app(IdentityService::class)->authToken($user);

        return $this->withCredentials()->withUnencryptedCookie('homer_auth', $cookieValue);
    }
}
