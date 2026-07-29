<?php

namespace App\Services;

use App\Models\Role;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Cookie\CookieJar;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Cookie;

class IdentityService
{
    public const AUTH_COOKIE = 'homer_auth';

    public const TIMEZONE = 'Asia/Ho_Chi_Minh';

    public function __construct(private readonly CookieJar $cookies) {}

    public function makeAuthCookie(User $user): Cookie
    {
        return $this->cookies->make(
            self::AUTH_COOKIE,
            $this->authToken($user),
            60 * 24 * 7,
            '/',
            config('session.domain'),
            (bool) (config('session.secure') ?? app()->environment('production')),
            (bool) config('session.http_only', true),
            false,
            config('session.same_site', 'lax')
        );
    }

    public function forgetAuthCookie(): Cookie
    {
        return $this->cookies->forget(self::AUTH_COOKIE);
    }

    public function authToken(User $user): string
    {
        $userId = (string) $user->id;
        $signature = $this->signatureFor($user);

        return $userId.'|'.$signature;
    }

    public function userFromRequest(Request $request): ?User
    {
        $value = (string) ($request->cookie(self::AUTH_COOKIE, '') ?: $request->header('X-Homer-Auth', ''));
        [$userId, $signature] = array_pad(explode('|', $value, 2), 2, '');

        if (! ctype_digit($userId)) {
            return null;
        }

        $user = User::query()->with('role')->where('bi_khoa', false)->find((int) $userId);

        return $user && hash_equals($this->signatureFor($user), $signature) ? $user : null;
    }

    public function requireBookingAccess(Request $request, ?string $email, bool $managementOnly = false): User
    {
        $actor = $this->userFromRequest($request);

        abort_unless($actor, 401, 'Chua dang nhap.');

        $role = $this->frontendRole($actor->role?->ma_vai_tro);
        if (in_array($role, ['admin', 'manager'], true)) {
            return $actor;
        }

        abort_if($managementOnly, 403, 'Khong co quyen quan ly don dat phong.');
        abort_if(
            $email && Str::lower($actor->email) !== Str::lower(trim($email)),
            403,
            'Khong co quyen thao tac voi don dat phong nay.'
        );

        return $actor;
    }

    public function userByEmailOrCreate(?string $email, ?string $name = null): User
    {
        $email = Str::lower(trim((string) ($email ?: 'guest@homer.com')));

        return User::query()->firstOrCreate(
            ['email' => $email],
            [
                'vai_tro_id' => $this->roleId($this->frontendRole('user')),
                'ho_ten' => $name ?: ($email === 'guest@homer.com' ? 'Khach Homer' : $email),
                'mat_khau' => Hash::make('123456'),
            ]
        );
    }

    /**
     * Create a customer account for a guest booking and return the one-time
     * plaintext password so it can be delivered to the customer by email.
     */
    public function userByEmailOrCreateForBooking(?string $email, ?string $name = null): array
    {
        $email = Str::lower(trim((string) ($email ?: 'guest@homer.com')));
        $existing = User::query()->where('email', $email)->first();

        if ($existing) {
            return [$existing, false, null];
        }

        $password = Str::random(12);
        $user = User::query()->create([
            'vai_tro_id' => $this->roleId('user'),
            'ho_ten' => $name ?: $email,
            'email' => $email,
            'mat_khau' => Hash::make($password),
        ]);

        return [$user, true, $password];
    }

    public function roleId(string $role): int
    {
        $dbCode = match (Str::lower(trim($role))) {
            'admin' => 'admin',
            'manager', 'quanly' => 'quanly',
            default => 'khach',
        };

        $label = match ($dbCode) {
            'admin' => 'Quan tri vien',
            'quanly' => 'Quan ly homestay',
            default => 'Khach hang',
        };

        return Role::query()->firstOrCreate(
            ['ma_vai_tro' => $dbCode],
            ['ten_vai_tro' => $label]
        )->id;
    }

    public function frontendRole(?string $roleCode): string
    {
        return match (Str::lower(trim((string) $roleCode))) {
            'admin' => 'admin',
            'quanly', 'manager' => 'manager',
            default => 'user',
        };
    }

    public function profileFromPayload(array $payload, ?User $user = null): array
    {
        $nestedProfile = is_array($payload['profile'] ?? null) ? $payload['profile'] : [];
        unset($payload['profile'], $payload['password'], $payload['mat_khau'], $payload['role'], $payload['isLocked'], $payload['bi_khoa']);
        unset($nestedProfile['password'], $nestedProfile['mat_khau'], $nestedProfile['role'], $nestedProfile['isLocked'], $nestedProfile['bi_khoa']);

        $profile = array_merge(
            array_filter([
                'name' => $user?->ho_ten,
                'email' => $user?->email,
                'phone' => $user?->so_dien_thoai,
                'gender' => $user?->gioi_tinh,
                'dob' => $user?->ngay_sinh ? $this->dateOnly($user->ngay_sinh) : null,
                'nationality' => $user?->quoc_tich,
                'address' => $user?->dia_chi,
                'avatar' => $user?->anh_dai_dien,
                'joinYear' => $user?->created_at?->format('Y'),
            ], fn ($value) => $value !== null),
            array_filter($payload, fn ($value) => $value !== null),
            array_filter($nestedProfile, fn ($value) => $value !== null)
        );

        return [
            'name' => $profile['name'] ?? $profile['fullName'] ?? $user?->ho_ten,
            'email' => $profile['email'] ?? $user?->email,
            'phone' => $profile['phone'] ?? $profile['so_dien_thoai'] ?? $user?->so_dien_thoai,
            'gender' => $profile['gender'] ?? $profile['gioi_tinh'] ?? $user?->gioi_tinh,
            'dob' => $profile['dob'] ?? $profile['ngay_sinh'] ?? ($user?->ngay_sinh ? $this->dateOnly($user->ngay_sinh) : null),
            'nationality' => $profile['nationality'] ?? $profile['quoc_tich'] ?? $user?->quoc_tich,
            'address' => $profile['address'] ?? $profile['dia_chi'] ?? $user?->dia_chi,
            'avatar' => $profile['avatar'] ?? $profile['avatarUrl'] ?? $user?->anh_dai_dien,
            'joinYear' => $profile['joinYear'] ?? $user?->created_at?->format('Y') ?? now(self::TIMEZONE)->format('Y'),
        ];
    }

    public function dateOnly(mixed $value, mixed $fallback = null): ?string
    {
        if ($value instanceof Carbon) {
            return $value->copy()->setTimezone(self::TIMEZONE)->toDateString();
        }

        if (! $value) {
            return $fallback ? $this->dateOnly($fallback) : null;
        }

        try {
            return Carbon::parse($value)->setTimezone(self::TIMEZONE)->toDateString();
        } catch (\Throwable) {
            return $fallback ? $this->dateOnly($fallback) : null;
        }
    }

    public function dateTime(mixed $value): Carbon
    {
        try {
            return Carbon::parse($value)->setTimezone(self::TIMEZONE);
        } catch (\Throwable) {
            return now(self::TIMEZONE);
        }
    }

    private function signatureFor(User $user): string
    {
        return hash_hmac(
            'sha256',
            $user->id.'|'.$user->mat_khau,
            (string) config('app.key')
        );
    }
}
