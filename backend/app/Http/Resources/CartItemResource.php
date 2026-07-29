<?php

namespace App\Http\Resources;

use App\Services\ImageStorageService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CartItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $unit = $this->unit;
        $type = $unit?->type;
        $imageStorage = app(ImageStorageService::class);
        $images = collect($unit?->images ?? [])
            ->map(fn ($image) => $imageStorage->url($image->duong_dan))
            ->filter()
            ->values()
            ->all();

        return [
            'id' => $this->id,
            'canId' => $unit?->id,
            'can_homestay_id' => $unit?->id,
            'loai_id' => $type?->id,
            'name' => $type ? "{$type->ten_loai} - {$unit?->ten_can}" : $unit?->ten_can,
            'ten_can' => $unit?->ten_can,
            'price' => (int) ($type?->gia_goc ?? 0),
            'image' => $images[0] ?? '',
            'images' => $images,
            'checkIn' => optional($this->ngay_nhan)->toDateString(),
            'checkOut' => optional($this->ngay_tra)->toDateString(),
        ];
    }
}
