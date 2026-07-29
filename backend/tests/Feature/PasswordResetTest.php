<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_forgot_password_creates_six_digit_otp_for_existing_email(): void
    {
        $this->seed();

        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'admin@homer.com',
        ])
            ->assertOk()
            ->assertJsonPath('data.sent', true)
            ->assertJsonPath('data.email', 'admin@homer.com')
            ->assertJsonPath('data.expiresInMinutes', 5);

        $otpRow = DB::table('password_resets')->where('email', 'admin@homer.com')->first();

        $this->assertNotNull($otpRow);
        $this->assertMatchesRegularExpression('/^\d{6}$/', $otpRow->otp);
        $this->assertNotNull($otpRow->expires_at);
    }

    public function test_reset_password_accepts_valid_otp_once(): void
    {
        $this->seed();

        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'admin@homer.com',
        ])->assertOk();

        $otp = DB::table('password_resets')->where('email', 'admin@homer.com')->value('otp');

        $this->postJson('/api/v1/auth/reset-password', [
            'email' => 'admin@homer.com',
            'otp' => $otp,
            'password' => 'new-password',
        ])->assertOk();

        $user = User::query()->where('email', 'admin@homer.com')->firstOrFail();
        $this->assertTrue(Hash::check('new-password', $user->mat_khau));

        $this->postJson('/api/v1/auth/reset-password', [
            'email' => 'admin@homer.com',
            'otp' => $otp,
            'password' => 'another-password',
        ])->assertUnprocessable();
    }
}
