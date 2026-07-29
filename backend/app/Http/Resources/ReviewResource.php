<?php

namespace App\Http\Resources;

use App\Services\ImageStorageService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

class ReviewResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $imageStorage = app(ImageStorageService::class);
        $images = $this->images
            ->map(fn ($image) => $imageStorage->url($image->duong_dan))
            ->filter()
            ->values()
            ->all();
        $avatarUrl = $imageStorage->url($this->user?->anh_dai_dien);
        $booking = $this->booking;
        $details = $booking?->details ?? collect();
        $linkedUnits = $this->units ?? collect();
        $canIds = $details->pluck('can_homestay_id')
            ->merge($linkedUnits->pluck('id'))->push($this->can_homestay_id)
            ->filter()->unique()->values();
        $loaiIds = $details->map(fn ($detail) => $detail->unit?->loai_homestay_id)
            ->merge($linkedUnits->map(fn ($unit) => $unit->loai_homestay_id))
            ->push($this->unit?->loai_homestay_id)->filter()->unique()->values();
        $unitId = $this->can_homestay_id ?: $canIds->first();
        $typeId = $this->unit?->loai_homestay_id ?: $loaiIds->first();

        return [
            'id' => $this->id,
            'bookingCode' => $booking?->ma_don,
            'name' => $this->user?->ho_ten ?? $booking?->ho_ten_khach ?? 'Khách hàng',
            'email' => $this->user?->email ?? $booking?->email_khach,
            'roomId' => $unitId,
            'canId' => $unitId,
            'can_homestay_id' => $unitId,
            'loaiId' => $typeId,
            'loai_homestay_id' => $typeId,
            'canIds' => $canIds->map(fn ($id) => (string) $id)->all(),
            'loaiIds' => $loaiIds->map(fn ($id) => (string) $id)->all(),
            'roomIds' => $canIds->map(fn ($id) => (string) $id)->all(),
            'stars' => (int) $this->so_sao,
            'comment' => $this->noi_dung ?? '',
            'date' => optional($this->ngay_danh_gia ?? $this->created_at)->toISOString(),
            'locked' => (bool) $this->bi_khoa,
            'isLocked' => (bool) $this->bi_khoa,
            'reviewViolated' => (bool) $this->vi_pham,
            'violation' => (bool) $this->vi_pham,
            'avatar' => Str::upper(Str::substr($this->user?->ho_ten ?? $booking?->ho_ten_khach ?? 'K', 0, 1)),
            'avatarUrl' => $avatarUrl,
            'image' => $images[0] ?? null,
            'images' => $images,
        ];
    }
}
