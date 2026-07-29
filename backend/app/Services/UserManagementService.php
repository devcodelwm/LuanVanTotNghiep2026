<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class UserManagementService
{
    public function __construct(
        private readonly IdentityService $identity,
        private readonly ImageStorageService $imageStorage
    ) {}

    public function all(): Collection
    {
        return User::query()->with('role')->orderBy('id')->get();
    }

    public function replace(array $users): Collection
    {
        DB::transaction(function () use ($users): void {
            foreach ($users as $payload) {
                if (! is_array($payload) || empty($payload['email'])) {
                    continue;
                }

                $email = Str::lower(trim((string) $payload['email']));
                $user = User::query()->firstOrNew(['email' => $email]);
                $profile = $this->identity->profileFromPayload($payload, $user);
                $currentRole = $user->exists ? ($user->role?->ma_vai_tro ?? 'user') : 'user';

                $user->fill([
                    'email' => $email,
                    'vai_tro_id' => $this->identity->roleId((string) ($payload['role'] ?? $currentRole)),
                    'ho_ten' => trim((string) ($payload['name'] ?? $profile['name'] ?? $email)),
                    'so_dien_thoai' => $payload['phone'] ?? $profile['phone'] ?? $user->so_dien_thoai,
                    'gioi_tinh' => $payload['gender'] ?? $profile['gender'] ?? $user->gioi_tinh,
                    'ngay_sinh' => $this->identity->dateOnly($payload['dob'] ?? $profile['dob'] ?? $user->ngay_sinh),
                    'quoc_tich' => $payload['nationality'] ?? $profile['nationality'] ?? $user->quoc_tich,
                    'dia_chi' => $payload['address'] ?? $profile['address'] ?? $user->dia_chi,
                    'anh_dai_dien' => array_key_exists('avatar', $payload)
                        ? $this->imageStorage->normalizeReference($payload['avatar'])
                        : $user->anh_dai_dien,
                    'bi_khoa' => (bool) ($payload['isLocked'] ?? $payload['bi_khoa'] ?? false),
                ]);

                if (! empty($payload['password'])) {
                    $user->mat_khau = Hash::make((string) $payload['password']);
                } elseif (! $user->exists) {
                    $user->mat_khau = Hash::make('123456');
                }

                $user->save();
            }
        });

        return $this->all();
    }

    public function setLocked(User $user, bool $locked): User
    {
        $user->update(['bi_khoa' => $locked]);

        return $user->fresh('role');
    }

    public function setRole(User $user, string $role): User
    {
        $user->update(['vai_tro_id' => $this->identity->roleId($role)]);

        return $user->fresh('role');
    }
}
