<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PasswordResetController extends Controller
{
    private const OTP_TTL_MINUTES = 5;

    public function sendOtp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $email = Str::lower(trim($data['email']));
        $user = User::query()->where('email', $email)->first();

        // Bước 1: Kiểm tra email có tồn tại trong hệ thống hay không.
        if (! $user) {
            throw ValidationException::withMessages([
                'email' => 'Email không tồn tại trong hệ thống.',
            ]);
        }

        // Bước 2: Sinh mã OTP ngẫu nhiên gồm đúng 6 chữ số.
        $otp = (string) random_int(100000, 999999);
        $expiresAt = Carbon::now()->addMinutes(self::OTP_TTL_MINUTES);

        DB::transaction(function () use ($email, $otp, $expiresAt): void {
            // Bước 3: Vô hiệu OTP cũ chưa dùng của email này để chỉ OTP mới nhất có hiệu lực.
            DB::table('password_resets')
                ->where('email', $email)
                ->whereNull('used_at')
                ->update(['used_at' => now(), 'updated_at' => now()]);

            DB::table('password_resets')->insert([
                'email' => $email,
                'otp' => $otp,
                'expires_at' => $expiresAt,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        });

        // Bước 4: Cấu hình mail và gửi OTP về Gmail của người dùng.
        $this->configureMailForOtp();
        $this->sendOtpMail($email, $otp, $expiresAt);

        return response()->json([
            'data' => [
                'sent' => true,
                'email' => $email,
                'expiresInMinutes' => self::OTP_TTL_MINUTES,
            ],
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'otp' => ['required', 'digits:6'],
            'password' => ['required', 'string', 'min:6'],
        ]);

        $email = Str::lower(trim($data['email']));
        $user = User::query()->where('email', $email)->first();

        if (! $user) {
            throw ValidationException::withMessages([
                'email' => 'Email không tồn tại trong hệ thống.',
            ]);
        }

        $otpRow = DB::table('password_resets')
            ->where('email', $email)
            ->where('otp', $data['otp'])
            ->whereNull('used_at')
            ->latest('id')
            ->first();

        // Bước 5: Kiểm tra OTP tồn tại và còn hạn 5 phút.
        if (! $otpRow || Carbon::parse($otpRow->expires_at)->isPast()) {
            throw ValidationException::withMessages([
                'otp' => 'Mã OTP không đúng hoặc đã hết hạn.',
            ]);
        }

        DB::transaction(function () use ($user, $data, $otpRow): void {
            $user->mat_khau = Hash::make($data['password']);
            $user->save();

            DB::table('password_resets')
                ->where('id', $otpRow->id)
                ->update(['used_at' => now(), 'updated_at' => now()]);
        });

        return response()->json(['data' => true]);
    }

    private function configureMailForOtp(): void
    {
        // Laravel dùng config/mail.php. Hàm này gom cấu hình SMTP Gmail từ .env.
        // Không hardcode Gmail App Password trong source code để tránh lộ secret.
        if (Config::get('mail.default') !== 'smtp') {
            return;
        }

        Config::set('mail.mailers.smtp.host', env('MAIL_HOST', 'smtp.gmail.com'));
        Config::set('mail.mailers.smtp.port', (int) env('MAIL_PORT', 587));
        Config::set('mail.mailers.smtp.scheme', env('MAIL_SCHEME', 'smtp'));
        Config::set('mail.mailers.smtp.username', env('MAIL_USERNAME'));
        Config::set('mail.mailers.smtp.password', env('MAIL_PASSWORD'));
        Config::set('mail.from.address', env('MAIL_FROM_ADDRESS', env('MAIL_USERNAME')));
        Config::set('mail.from.name', env('MAIL_FROM_NAME', 'Homer'));
    }

    private function sendOtpMail(string $email, string $otp, Carbon $expiresAt): void
    {
        $message = "Mã OTP đặt lại mật khẩu Homer của bạn là: {$otp}\n\n"
            . 'Mã này có hiệu lực đến '
            . $expiresAt->timezone(config('app.timezone'))->format('H:i d/m/Y')
            . ".\nNếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.";

        Mail::raw($message, function ($mail) use ($email): void {
            $mail->to($email)->subject('Mã OTP đặt lại mật khẩu Homer');
        });
    }
}
