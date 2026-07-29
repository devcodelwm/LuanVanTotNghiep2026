<?php

namespace App\Http\Resources;

use App\Services\IdentityService;
use App\Services\ImageStorageService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $avatarUrl = app(ImageStorageService::class)->url($this->anh_dai_dien) ?? '';
        $profile = [
            'name' => $this->ho_ten,
            'email' => $this->email,
            'phone' => $this->so_dien_thoai ?? '',
            'dob' => optional($this->ngay_sinh)->toDateString(),
            'gender' => $this->gioi_tinh ?? '',
            'nationality' => $this->quoc_tich ?? '',
            'address' => $this->dia_chi ?? '',
            'avatar' => $avatarUrl,
            'joinYear' => optional($this->created_at)->year ?? now(IdentityService::TIMEZONE)->year,
        ];

        return [
            'id' => $this->id,
            'email' => $this->email,
            'name' => $this->ho_ten,
            'role' => app(IdentityService::class)->frontendRole($this->role?->ma_vai_tro),
            'isLocked' => (bool) $this->bi_khoa,
            'password' => '',
            'profile' => $profile,
            'avatar' => $avatarUrl,
        ];
    }
}
