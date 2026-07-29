<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Amenity;
use App\Models\Coupon;
use App\Models\Holiday;
use App\Models\HomestayType;
use App\Models\HomestayUnit;
use App\Models\Maintenance;
use App\Models\MonthlyPriceAdjustment;
use App\Services\BookingPriceService;
use App\Services\ImageStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HomestayCatalogController extends Controller
{
    public function __construct(private readonly ImageStorageService $imageStorage) {}

    public function listings(Request $request): JsonResponse
    {
        $includeInactive = $request->boolean('include_inactive');

        $query = HomestayUnit::query()
            ->with(['type.amenities', 'images'])
            ->withCount(['reviews as review_count' => fn ($reviewQuery) => $reviewQuery
                ->where('bi_khoa', false)
                ->where('vi_pham', false)])
            ->withAvg(['reviews as rating' => fn ($reviewQuery) => $reviewQuery
                ->where('bi_khoa', false)
                ->where('vi_pham', false)], 'so_sao');

        if (! $includeInactive) {
            $query
                ->where('trang_thai', 'hoat_dong')
                ->whereHas('type', fn ($typeQuery) => $typeQuery->where('trang_thai', 'hoat_dong'));
        }

        if ($request->filled('loai_homestay_id')) {
            $query->where('loai_homestay_id', $request->integer('loai_homestay_id'));
        }

        return response()->json([
            'data' => $query->orderBy('loai_homestay_id')->orderBy('ten_can')->get()->map(fn (HomestayUnit $unit) => $this->mapListing($unit)),
        ]);
    }

    public function showUnit(HomestayUnit $unit): JsonResponse
    {
        $unit->load(['type.amenities', 'images'])
            ->loadCount(['reviews as review_count' => fn ($reviewQuery) => $reviewQuery
                ->where('bi_khoa', false)
                ->where('vi_pham', false)])
            ->loadAvg(['reviews as rating' => fn ($reviewQuery) => $reviewQuery
                ->where('bi_khoa', false)
                ->where('vi_pham', false)], 'so_sao');

        return response()->json([
            'data' => $this->mapListing($unit),
        ]);
    }

    public function types(): JsonResponse
    {
        $types = HomestayType::query()
            ->with(['amenities', 'units.images'])
            ->withCount(['units as so_luong_can'])
            ->orderBy('id')
            ->get()
            ->map(function (HomestayType $type) {
                $firstImage = $type->units
                    ->flatMap(fn (HomestayUnit $unit) => $unit->images)
                    ->sortBy([['la_anh_chinh', 'desc'], ['thu_tu', 'asc']])
                    ->first();

                return [
                    'id' => $type->id,
                    'ten_loai' => $type->ten_loai,
                    'name' => $type->ten_loai,
                    'mo_ta' => $type->mo_ta,
                    'description' => $type->mo_ta,
                    'suc_chua' => $type->suc_chua,
                    'maxGuests' => $type->suc_chua,
                    'gia_goc' => $type->gia_goc,
                    'price' => $type->gia_goc,
                    'so_phong_ngu' => $type->so_phong_ngu,
                    'so_phong_tam' => $type->so_phong_tam,
                    'dien_tich' => $type->dien_tich,
                    'icon' => $type->icon,
                    'image' => $this->imageStorage->url($firstImage?->duong_dan),
                    'amenities' => $type->amenities->pluck('ma_tien_ich')->values(),
                    'so_luong_can' => $type->so_luong_can,
                    'gia_tri_phu_thu_cuoi_tuan' => (float) $type->gia_tri_phu_thu_cuoi_tuan,
                    'gia_tri_phu_thu_ngay_le' => (float) $type->gia_tri_phu_thu_ngay_le,
                    'trang_thai' => $type->trang_thai,
                ];
            });

        return response()->json(['data' => $types]);
    }

    public function metadata(): JsonResponse
    {
        Maintenance::syncStatuses();

        return response()->json([
            'data' => [
                'tien_ich' => Amenity::query()->orderBy('id')->get(),
                'ngay_le' => Holiday::query()->orderBy('ngay_bat_dau')->get(),
                'bao_tri_can' => Maintenance::query()->orderBy('can_homestay_id')->orderBy('ngay_bat_dau')->get(),
                'gia_theo_thang' => MonthlyPriceAdjustment::query()->orderBy('thang')->get(),
                'ma_giam_gia' => Coupon::query()->where('trang_thai', 'hoat_dong')->orderBy('ma')->get(),
            ],
        ]);
    }

    public function price(Request $request, BookingPriceService $priceService): JsonResponse
    {
        $validated = $request->validate([
            'loai_homestay_id' => ['required', 'integer', 'exists:loai_homestay,id'],
            'check_in' => ['required', 'date'],
            'check_out' => ['required', 'date', 'after:check_in'],
            'so_luong' => ['nullable', 'integer', 'min:1'],
        ]);

        return response()->json([
            'data' => $priceService->calculate(
                (int) $validated['loai_homestay_id'],
                $validated['check_in'],
                $validated['check_out'],
                (int) ($validated['so_luong'] ?? 1)
            ),
        ]);
    }

    private function mapListing(HomestayUnit $unit): array
    {
        $type = $unit->type;
        $images = $unit->images
            ->sortBy([['la_anh_chinh', 'desc'], ['thu_tu', 'asc']])
            ->map(fn ($image) => $this->imageStorage->url($image->duong_dan))
            ->filter()
            ->values();
        $primaryImage = $images->first();

        return [
            'id' => $unit->id,
            'canId' => $unit->id,
            'ten_can' => $unit->ten_can,
            'loai_id' => $type->id,
            'loai_homestay_id' => $type->id,
            'ten_loai' => $type->ten_loai,
            'name' => "{$type->ten_loai} - {$unit->ten_can}",
            'description' => $type->mo_ta,
            'mo_ta' => $type->mo_ta,
            'image' => $primaryImage,
            'images' => $images,
            'extraImages' => $images->slice(1)->values(),
            'price' => (int) $type->gia_goc,
            'gia_goc' => (int) $type->gia_goc,
            'maxGuests' => (int) $type->suc_chua,
            'suc_chua' => (int) $type->suc_chua,
            'area' => (int) $type->dien_tich,
            'bedrooms' => (int) $type->so_phong_ngu,
            'bathrooms' => (int) $type->so_phong_tam,
            'rating' => $unit->rating !== null ? round((float) $unit->rating, 1) : 0,
            'reviewCount' => (int) ($unit->review_count ?? 0),
            'amenities' => $type->amenities->pluck('ma_tien_ich')->values(),
            'gia_tri_phu_thu_cuoi_tuan' => (float) $type->gia_tri_phu_thu_cuoi_tuan,
            'gia_tri_phu_thu_ngay_le' => (float) $type->gia_tri_phu_thu_ngay_le,
            'trang_thai' => $unit->trang_thai,
        ];
    }
}
