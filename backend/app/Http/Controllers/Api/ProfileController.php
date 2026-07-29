<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Profile\ChangePasswordRequest;
use App\Http\Requests\Profile\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Services\IdentityService;
use App\Services\ImageStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class ProfileController extends Controller
{
    public function __construct(
        private readonly IdentityService $identity,
        private readonly ImageStorageService $imageStorage
    ) {}

    public function update(UpdateProfileRequest $request): JsonResponse
    {
        $data = $request->validated();
        $user = $request->user();
        $profile = $this->identity->profileFromPayload($data['profile'] ?? [], $user);
        $profile['email'] = $user->email;
        $oldAvatar = $user->getRawOriginal('anh_dai_dien');
        $newAvatar = null;

        try {
            if ($request->hasFile('avatar_file')) {
                $newAvatar = $this->imageStorage->store($request->file('avatar_file'), 'avatars');
                $profile['avatar'] = $newAvatar;
            } elseif ($request->boolean('remove_avatar')) {
                $profile['avatar'] = null;
            } elseif (isset($data['avatar'])) {
                $profile['avatar'] = $this->imageStorage->normalizeReference($data['avatar']);
            }

            $user->fill([
                'ho_ten' => trim((string) ($profile['name'] ?? $user->ho_ten)),
                'so_dien_thoai' => $profile['phone'] ?? $user->so_dien_thoai,
                'gioi_tinh' => $profile['gender'] ?? $user->gioi_tinh,
                'ngay_sinh' => $this->identity->dateOnly($profile['dob'] ?? $user->ngay_sinh),
                'quoc_tich' => $profile['nationality'] ?? $user->quoc_tich,
                'dia_chi' => $profile['address'] ?? $user->dia_chi,
                'anh_dai_dien' => array_key_exists('avatar', $profile)
                    ? $profile['avatar']
                    : $user->anh_dai_dien,
            ])->save();
        } catch (\Throwable $exception) {
            $this->imageStorage->delete($newAvatar);
            throw $exception;
        }

        $currentAvatar = $user->getRawOriginal('anh_dai_dien');
        if ($oldAvatar !== $currentAvatar) {
            $this->imageStorage->delete($oldAvatar);
        }
        $profile['avatar'] = $this->imageStorage->url($currentAvatar);

        return response()->json(['data' => [
            'user' => (new UserResource($user->load('role')))->resolve($request),
            'profile' => $profile,
            'avatar' => $this->imageStorage->url($currentAvatar),
        ]]);
    }

    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $data = $request->validated();
        $user = $request->user();

        if (! $user || ! Hash::check($data['oldPassword'], $user->mat_khau)) {
            throw ValidationException::withMessages(['oldPassword' => 'Mat khau hien tai khong chinh xac.']);
        }

        $user->update(['mat_khau' => Hash::make($data['newPassword'])]);

        return response()->json(['data' => true])
            ->withCookie($this->identity->makeAuthCookie($user->fresh()));
    }
}
