<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class RegistrationOtpTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_sends_a_six_digit_otp_without_creating_an_account(): void
    {
        $this->seed();

        $this->postJson('/api/v1/auth/register', [
            'name' => 'New User',
            'email' => 'new-user@example.com',
            'password' => 'secret123',
        ])
            ->assertOk()
            ->assertJsonPath('data.sent', true)
            ->assertJsonPath('data.expiresInMinutes', 5);

        $pending = DB::table('pending_registrations')->where('email', 'new-user@example.com')->first();

        $this->assertNotNull($pending);
        $this->assertFalse(User::query()->where('email', 'new-user@example.com')->exists());
        $this->assertNotSame('secret123', $pending->password_hash);
    }

    public function test_valid_registration_otp_creates_and_logs_in_the_account(): void
    {
        $this->seed();

        DB::table('pending_registrations')->insert([
            'email' => 'verified@example.com',
            'name' => 'Verified User',
            'password_hash' => Hash::make('secret123'),
            'otp_hash' => Hash::make('654321'),
            'failed_attempts' => 0,
            'expires_at' => now()->addMinutes(5),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->postJson('/api/v1/auth/register/verify', [
            'email' => 'verified@example.com',
            'otp' => '654321',
        ])
            ->assertCreated()
            ->assertJsonPath('data.email', 'verified@example.com')
            ->assertJsonPath('data.name', 'Verified User');

        $user = User::query()->where('email', 'verified@example.com')->firstOrFail();
        $this->assertTrue(Hash::check('secret123', $user->mat_khau));
        $this->assertDatabaseMissing('pending_registrations', ['email' => 'verified@example.com']);
    }

    public function test_expired_registration_otp_cannot_create_an_account(): void
    {
        $this->seed();

        DB::table('pending_registrations')->insert([
            'email' => 'expired@example.com',
            'name' => 'Expired User',
            'password_hash' => Hash::make('secret123'),
            'otp_hash' => Hash::make('123456'),
            'failed_attempts' => 0,
            'expires_at' => now()->subSecond(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->postJson('/api/v1/auth/register/verify', [
            'email' => 'expired@example.com',
            'otp' => '123456',
        ])->assertUnprocessable();

        $this->assertFalse(User::query()->where('email', 'expired@example.com')->exists());
    }
}
