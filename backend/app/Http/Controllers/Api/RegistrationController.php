<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class RegistrationController extends Controller
{
    private const OTP_TTL_MINUTES = 5;

    private const MAX_FAILED_ATTEMPTS = 5;


    public function sendOtp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:191'],
            'password' => ['required', 'string', 'min:6'],
        ]);

        $email = Str::lower(trim($data['email']));

        if (User::query()->where('email', $email)->exists()) {
            throw ValidationException::withMessages([
                'email' => 'Email nay da duoc su dung.',
            ]);
        }

        $otp = (string) random_int(100000, 999999);
        $expiresAt = Carbon::now()->addMinutes(self::OTP_TTL_MINUTES);

        DB::table('pending_registrations')->updateOrInsert(
            ['email' => $email],
            [
                'name' => trim($data['name']),
                'password_hash' => Hash::make($data['password']),
                'otp_hash' => Hash::make($otp),
                'failed_attempts' => 0,
                'expires_at' => $expiresAt,
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );

        $message = "Ma OTP dang ky tai khoan Homer cua ban la: {$otp}\n\n"
            . 'Ma co hieu luc den '
            . $expiresAt->timezone(config('app.timezone'))->format('H:i d/m/Y')
            . ".\nNeu ban khong yeu cau dang ky, vui long bo qua email nay.";

        Mail::raw($message, function ($mail) use ($email): void {
            $mail->to($email)->subject('Ma OTP dang ky tai khoan Homer');
        });

        return response()->json([
            'data' => [
                'sent' => true,
                'email' => $email,
                'expiresInMinutes' => self::OTP_TTL_MINUTES,
            ],
        ]);
    }

    public function verifyOtp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'otp' => ['required', 'digits:6'],
        ]);

        $email = Str::lower(trim($data['email']));
        $pending = DB::table('pending_registrations')->where('email', $email)->first();

        if (! $pending || Carbon::parse($pending->expires_at)->isPast()) {
            throw ValidationException::withMessages([
                'otp' => 'OTP đã hết hạn',
                'otp_expired' => '1',
            ]);
        }

        if ($pending->failed_attempts >= self::MAX_FAILED_ATTEMPTS) {
            throw ValidationException::withMessages([
                'otp' => 'Bạn đã nhập sai quá nhiều lần',
                'otp_locked' => '1',
            ]);
        }

        if (! Hash::check($data['otp'], $pending->otp_hash)) {
            $failedAttempts = (int) $pending->failed_attempts + 1;
            if ($failedAttempts >= self::MAX_FAILED_ATTEMPTS) {
                DB::table('pending_registrations')->where('id', $pending->id)->delete();

                throw ValidationException::withMessages([
                    'otp' => 'Bạn đã nhập sai quá nhiều lần',
                    'otp_locked' => '1',
                ]);
            }

            DB::table('pending_registrations')->where('id', $pending->id)->update([
                'failed_attempts' => $failedAttempts,
                'updated_at' => now(),
            ]);

            throw ValidationException::withMessages([
                'otp' => 'OTP không đúng',
            ]);
        }

        $user = DB::transaction(function () use ($email, $pending): User {
            if (User::query()->where('email', $email)->exists()) {
                throw ValidationException::withMessages([
                    'email' => 'Email nay da duoc su dung.',
                ]);
            }

            $roleId = Role::query()->where('ma_vai_tro', 'user')->value('id')
                ?? Role::query()->where('ma_vai_tro', 'khach')->value('id');

            $user = User::query()->create([
                'vai_tro_id' => $roleId,
                'ho_ten' => $pending->name,
                'email' => $email,
                'mat_khau' => $pending->password_hash,
            ]);

            DB::table('pending_registrations')->where('id', $pending->id)->delete();

            return $user;
        });

        $user->load('role');
        $frontendUser = [
            'id' => $user->id,
            'email' => $user->email,
            'name' => $user->ho_ten,
            'role' => match ($user->role?->ma_vai_tro) {
                'admin' => 'admin',
                'quanly' => 'manager',
                default => 'user',
            },
            'isLocked' => (bool) $user->bi_khoa,
        ];

        return response()->json(['data' => $frontendUser], 201);
    }
}
