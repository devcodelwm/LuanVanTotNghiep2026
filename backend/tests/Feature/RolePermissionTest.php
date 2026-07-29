<?php

namespace Tests\Feature;

use App\Models\Coupon;
use App\Models\User;
use App\Services\IdentityService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RolePermissionTest extends TestCase
{
    use RefreshDatabase;

    public function test_users_endpoint_is_admin_only(): void
    {
        $this->seed();

        $this->getJson('/api/v1/users')->assertUnauthorized();
        $this->withHomerUser('manager@homer.com')->getJson('/api/v1/users')->assertForbidden();
        $this->withHomerUser('admin@homer.com')->getJson('/api/v1/users')->assertOk();
    }

    public function test_manager_can_manage_allowed_catalog_configuration(): void
    {
        $this->seed();

        $this->withHomerUser('manager@homer.com')
            ->postJson('/api/v1/ngay-le', [
                'ten_ngay_le' => 'Ngay le test',
                'ngay' => '2026-08-01',
            ])
            ->assertOk()
            ->assertJsonPath('data.ten_ngay_le', 'Ngay le test');
    }

    public function test_saving_coupon_list_preserves_cash_discount_type_while_deleting_another_coupon(): void
    {
        $this->seed();

        Coupon::query()->create([
            'ma' => 'GIAM200K',
            'loai_giam_gia' => 'tien_mat',
            'gia_tri_giam_gia' => 200000,
            'gia_tri_don_toi_thieu' => 1000000,
            'muc_giam_toi_da' => 200000,
            'trang_thai' => 'hoat_dong',
        ]);

        $this->withHomerUser('manager@homer.com')
            ->putJson('/api/v1/ma-giam-gia', ['coupons' => [[
                'code' => 'GIAM200K',
                'type' => 'tien_mat',
                'discount' => 200000,
                'minPrice' => 1000000,
                'maxDiscount' => 200000,
            ]]])
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.loai_giam_gia', 'tien_mat');

        $this->assertDatabaseHas('ma_giam_gia', [
            'ma' => 'GIAM200K',
            'loai_giam_gia' => 'tien_mat',
            'gia_tri_giam_gia' => 200000,
        ]);
    }

    public function test_user_cannot_call_management_endpoints(): void
    {
        $this->seed();

        $this->withHomerUser('user@homer.com')
            ->putJson('/api/v1/ma-giam-gia', ['coupons' => []])
            ->assertForbidden();
    }

    public function test_all_bookings_are_available_to_manager_and_admin(): void
    {
        $this->seed();

        $this->withHomerUser('manager@homer.com')
            ->getJson('/api/v1/bookings')
            ->assertOk();

        $this->withHomerUser('admin@homer.com')
            ->getJson('/api/v1/bookings')
            ->assertOk();
    }

    private function withHomerUser(string $email): self
    {
        $user = User::query()->where('email', $email)->firstOrFail();
        $cookieValue = app(IdentityService::class)->authToken($user);

        return $this->withCredentials()->withUnencryptedCookie('homer_auth', $cookieValue);
    }
}
