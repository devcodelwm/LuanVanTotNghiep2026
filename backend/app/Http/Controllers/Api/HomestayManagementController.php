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
use App\Services\ImageStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class HomestayManagementController extends Controller
{
    public function __construct(private readonly ImageStorageService $imageStorage) {}

    public function saveType(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'id' => ['nullable', 'integer'],
            'name' => ['nullable', 'string', 'max:255'],
            'ten_loai' => ['nullable', 'string', 'max:255'],
            'price' => ['nullable', 'numeric', 'min:0'],
            'gia_goc' => ['nullable', 'numeric', 'min:0'],
            'maxGuests' => ['required', 'integer', 'min:1'],
            'suc_chua' => ['nullable', 'integer', 'min:1'],
            'description' => ['nullable', 'string'],
            'mo_ta' => ['nullable', 'string'],
            'area' => ['required', 'numeric', 'min:0'],
            'bedrooms' => ['required', 'integer', 'min:0'],
            'bathrooms' => ['required', 'integer', 'min:0'],
            'icon' => ['nullable', 'string', 'max:50'],
            'amenities' => ['nullable', 'array'],
            'gia_tri_phu_thu_cuoi_tuan' => ['nullable', 'numeric', 'min:0'],
            'gia_tri_phu_thu_ngay_le' => ['nullable', 'numeric', 'min:0'],
            'trang_thai' => ['nullable', 'string', 'max:30'],
        ]);

        $type = DB::transaction(function () use ($validated) {
            $payload = [
                'ten_loai' => $validated['ten_loai'] ?? $validated['name'] ?? '',
                'mo_ta' => $validated['mo_ta'] ?? $validated['description'] ?? null,
                'suc_chua' => $validated['suc_chua'] ?? $validated['maxGuests'] ?? 1,
                'so_phong_ngu' => $validated['bedrooms'] ?? 1,
                'so_phong_tam' => $validated['bathrooms'] ?? 1,
                'dien_tich' => $validated['area'],
                'gia_goc' => (int) ($validated['gia_goc'] ?? $validated['price'] ?? 0),
                'icon' => $validated['icon'] ?? 'hotel',
                'gia_tri_phu_thu_cuoi_tuan' => $validated['gia_tri_phu_thu_cuoi_tuan'] ?? 0,
                'gia_tri_phu_thu_ngay_le' => $validated['gia_tri_phu_thu_ngay_le'] ?? 0,
                'trang_thai' => $validated['trang_thai'] ?? 'hoat_dong',
            ];

            if (isset($validated['id'])) {
                $type = HomestayType::query()->findOrFail($validated['id']);
                $type->update($payload);
            } else {
                $type = HomestayType::query()->create($payload);
            }

            if (array_key_exists('amenities', $validated)) {
                $amenityIds = collect($validated['amenities'] ?? [])
                    ->filter()
                    ->map(fn ($code) => Amenity::query()->firstOrCreate(
                        ['ma_tien_ich' => (string) $code],
                        ['ten_tien_ich' => (string) $code]
                    )->id)
                    ->values();
                $type->amenities()->sync($amenityIds);
            }

            return $type->fresh(['amenities']);
        });

        return response()->json(['data' => $type]);
    }

    public function deleteType(int $id): JsonResponse
    {
        DB::transaction(function () use ($id) {
            $type = HomestayType::query()->withCount('units')->findOrFail($id);

            if ($type->units_count > 0) {
                abort(422, 'Loai homestay con can vat ly rang buoc, khong the xoa.');
            }

            $type->amenities()->detach();
            $type->delete();
        });

        return response()->json(['deleted' => true]);
    }

    public function saveUnit(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'id' => ['nullable', 'integer'],
            'loai_homestay_id' => ['required', 'integer', 'exists:loai_homestay,id'],
            'ten_can' => ['required', 'string', 'max:255'],
            'trang_thai' => ['nullable', 'string', 'max:30'],
            'images' => ['nullable', 'array'],
            'images.*' => ['string', 'max:2048'],
            'existing_images' => ['nullable', 'array', 'max:10'],
            'existing_images.*' => ['string', 'max:2048'],
            'image_files' => ['nullable', 'array', 'max:10'],
            'image_files.*' => ['file', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'],
            'sync_images' => ['nullable', 'boolean'],
        ]);

        $existingReferences = collect($validated['existing_images'] ?? $validated['images'] ?? [])
            ->map(fn ($image) => $this->imageStorage->normalizeReference($image))
            ->filter()
            ->unique()
            ->values();
        $newPaths = collect();

        try {
            foreach ($request->file('image_files', []) as $file) {
                $newPaths->push($this->imageStorage->store($file, 'homestays'));
            }

            $allPaths = $existingReferences->concat($newPaths)->unique()->values();
            if ($allPaths->count() > 10) {
                throw ValidationException::withMessages([
                    'image_files' => 'Moi can homestay chi duoc luu toi da 10 anh.',
                ]);
            }

            $syncImages = $request->boolean('sync_images')
                || array_key_exists('images', $validated)
                || array_key_exists('existing_images', $validated)
                || $request->hasFile('image_files');
            $removedPaths = collect();

            $unit = DB::transaction(function () use ($validated, $syncImages, $allPaths, &$removedPaths) {
                $payload = [
                    'loai_homestay_id' => $validated['loai_homestay_id'],
                    'ten_can' => trim($validated['ten_can']),
                    'trang_thai' => $validated['trang_thai'] ?? 'hoat_dong',
                ];

                if (isset($validated['id'])) {
                    $unit = HomestayUnit::query()->with('images')->findOrFail($validated['id']);
                    $unit->update($payload);
                    $unit->refresh();
                } else {
                    $unit = HomestayUnit::query()->create($payload);
                    $unit->setRelation('images', collect());
                }

                if ($syncImages) {
                    $currentPaths = $unit->images->pluck('duong_dan');
                    $keptManagedPaths = $allPaths
                        ->map(fn ($path) => $this->imageStorage->managedPath($path))
                        ->filter()
                        ->unique();

                    $removedPaths = $currentPaths->filter(function ($path) use ($keptManagedPaths) {
                        $managedPath = $this->imageStorage->managedPath($path);

                        return $managedPath !== null && ! $keptManagedPaths->contains($managedPath);
                    })->values();

                    $unit->images()->delete();
                    foreach ($allPaths as $index => $path) {
                        $unit->images()->create([
                            'duong_dan' => $path,
                            'la_anh_chinh' => $index === 0,
                            'thu_tu' => $index + 1,
                        ]);
                    }
                }

                return $unit->fresh(['images', 'type']);
            });
        } catch (\Throwable $exception) {
            $this->imageStorage->deleteMany($newPaths);
            throw $exception;
        }

        $this->imageStorage->deleteMany($removedPaths);

        return response()->json(['data' => $this->serializeUnit($unit)]);
    }

    public function deleteUnit(int $id): JsonResponse
    {
        $imagePaths = collect();

        DB::transaction(function () use ($id, &$imagePaths) {
            $unit = HomestayUnit::query()->with('images')->findOrFail($id);

            // Do not remove a physical room while it is still referenced by
            // an active/past booking. Besides protecting booking history,
            // this gives the manager a useful business error instead of a
            // database FK error.
            $blockedBookingStatuses = [
                'cho_thanh_toan', 'cho_xac_nhan', 'pending',
                'chờ thanh toán', 'chờ xác nhận',
                'da_xac_nhan', 'confirmed', 'Đã xác nhận',
                'dang_yeu_cau_huy', 'dang_yeu_cau_huy_don',
                'cancel_requested', 'đang yêu cầu hủy đơn',
                'hoan_thanh', 'Hoàn thành',
            ];

            $bookingDetails = DB::table('chi_tiet_don_dat_can as detail')
                ->join('don_dat_can as booking', 'booking.id', '=', 'detail.don_dat_can_id')
                ->where('detail.can_homestay_id', $unit->id)
                ->select('booking.trang_thai');

            if ((clone $bookingDetails)->whereIn('booking.trang_thai', $blockedBookingStatuses)->exists()) {
                abort(422, 'Không thể xóa căn: căn còn đơn đang chờ thanh toán, đang yêu cầu hủy, đã xác nhận hoặc đã hoàn thành.');
            }

            // chi_tiet_don_dat_can has a RESTRICT foreign key. Keep the
            // booking history intact, including cancelled bookings, rather
            // than allowing the request to fail later with a SQL error.
            if ($bookingDetails->exists()) {
                abort(422, 'Không thể xóa căn: căn còn lịch sử đơn đặt phòng.');
            }

            if (DB::table('chi_tiet_len_lich')->where('can_homestay_id', $unit->id)->exists()) {
                abort(422, 'Không thể xóa căn: căn còn được sử dụng trong lịch đặt.');
            }

            $imagePaths = $unit->images->pluck('duong_dan');
            $unit->images()->delete();
            $unit->maintenances()->delete();
            $unit->delete();
        });

        $this->imageStorage->deleteMany($imagePaths);

        return response()->json(['deleted' => true]);
    }

    private function serializeUnit(HomestayUnit $unit): array
    {
        $images = $unit->images
            ->sortBy([['la_anh_chinh', 'desc'], ['thu_tu', 'asc']])
            ->map(fn ($image) => $this->imageStorage->url($image->duong_dan))
            ->filter()
            ->values();

        return [
            'id' => $unit->id,
            'canId' => $unit->id,
            'loai_homestay_id' => $unit->loai_homestay_id,
            'ten_can' => $unit->ten_can,
            'trang_thai' => $unit->trang_thai,
            'image' => $images->first(),
            'images' => $images,
            'extraImages' => $images->slice(1)->values(),
            'type' => $unit->type,
        ];
    }

    public function saveHoliday(Request $request): JsonResponse
    {
        if (! $request->filled('ngay_bat_dau') && $request->filled('ngay')) {
            $request->merge(['ngay_bat_dau' => $request->input('ngay')]);
        }
        if (! $request->filled('ngay_ket_thuc') && $request->filled('ngay_bat_dau')) {
            $request->merge(['ngay_ket_thuc' => $request->input('ngay_bat_dau')]);
        }

        $validated = $request->validate([
            'id' => ['nullable', 'integer'],
            'ten_ngay_le' => ['required', 'string', 'max:255'],
            'ngay_bat_dau' => ['required', 'date'],
            'ngay_ket_thuc' => ['required', 'date', 'after_or_equal:ngay_bat_dau'],
            'lap_lai_hang_nam' => ['nullable', 'boolean'],
            'ghi_chu' => ['nullable', 'string'],
        ]);

        $payload = [
            'ten_ngay_le' => $validated['ten_ngay_le'],
            'ngay_bat_dau' => $validated['ngay_bat_dau'],
            'ngay_ket_thuc' => $validated['ngay_ket_thuc'],
            'lap_lai_hang_nam' => (bool) ($validated['lap_lai_hang_nam'] ?? false),
            'ghi_chu' => $validated['ghi_chu'] ?? null,
        ];

        $holiday = isset($validated['id'])
            ? Holiday::query()->updateOrCreate(['id' => $validated['id']], $payload)
            : Holiday::query()->create($payload);

        return response()->json(['data' => $holiday]);
    }

    public function deleteHoliday(int $id): JsonResponse
    {
        Holiday::query()->findOrFail($id)->delete();

        return response()->json(['deleted' => true]);
    }

    public function saveMonthlyAdjustments(Request $request): JsonResponse
    {
        $data = $request->input('data', $request->all());

        for ($month = 1; $month <= 12; $month++) {
            MonthlyPriceAdjustment::query()->updateOrCreate(
                ['thang' => $month],
                ['ty_le_dieu_chinh' => (float) ($data[$month] ?? $data[(string) $month] ?? 0)]
            );
        }

        return response()->json([
            'data' => MonthlyPriceAdjustment::query()->orderBy('thang')->get(),
        ]);
    }

    public function saveCoupons(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'coupons' => ['present', 'array'],
            'coupons.*.code' => ['required', 'string', 'max:50'],
            'coupons.*.type' => ['nullable', Rule::in(['phan_tram', 'tien_mat'])],
            'coupons.*.loai_giam_gia' => ['nullable', Rule::in(['phan_tram', 'tien_mat'])],
            'coupons.*.discount' => ['required', 'numeric', 'min:0'],
            'coupons.*.minPrice' => ['nullable', 'numeric', 'min:0'],
            'coupons.*.maxDiscount' => ['nullable', 'numeric', 'min:0'],
            'coupons.*.ngay_bat_dau' => ['nullable', 'date'],
            'coupons.*.ngay_ket_thuc' => ['nullable', 'date'],
            'coupons.*.gioi_han_su_dung' => ['nullable', 'integer', 'min:1'],
        ]);

        DB::transaction(function () use ($validated) {
            $codes = collect($validated['coupons'])->pluck('code')->map(fn ($code) => strtoupper(trim($code)));
            if ($codes->isEmpty()) {
                Coupon::query()->delete();
            } else {
                Coupon::query()->whereNotIn('ma', $codes)->delete();
            }

            foreach ($validated['coupons'] as $coupon) {
                $code = strtoupper(trim($coupon['code']));
                $existing = Coupon::query()->where('ma', $code)->first();
                $discountType = $coupon['type']
                    ?? $coupon['loai_giam_gia']
                    ?? $existing?->loai_giam_gia
                    ?? 'phan_tram';

                if ($discountType === 'phan_tram' && (float) $coupon['discount'] > 100) {
                    abort(422, "Mã {$code}: mức giảm phần trăm không được vượt quá 100%.");
                }

                Coupon::query()->updateOrCreate(
                    ['ma' => $code],
                    [
                        'loai_giam_gia' => $discountType,
                        'gia_tri_giam_gia' => $coupon['discount'],
                        'gia_tri_don_toi_thieu' => $coupon['minPrice'] ?? 0,
                        'muc_giam_toi_da' => $discountType === 'phan_tram'
                            ? ($coupon['maxDiscount'] ?? 0)
                            : 0,
                        'ngay_bat_dau' => $coupon['ngay_bat_dau'] ?? null,
                        'ngay_ket_thuc' => $coupon['ngay_ket_thuc'] ?? null,
                        'gioi_han_su_dung' => $coupon['gioi_han_su_dung'] ?? null,
                        'trang_thai' => 'hoat_dong',
                    ]
                );
            }
        });

        return response()->json(['data' => Coupon::query()->orderBy('ma')->get()]);
    }

    public function saveMaintenance(Request $request): JsonResponse
    {
        Maintenance::syncStatuses();

        $validated = $request->validate([
            'id' => ['nullable', 'integer'],
            'can_homestay_id' => ['required', 'integer', 'exists:can_homestay,id'],
            'ngay_bat_dau' => ['required', 'date'],
            'ngay_ket_thuc' => ['required', 'date', 'after_or_equal:ngay_bat_dau'],
            'ly_do' => ['nullable', 'string'],
            'trang_thai' => ['nullable', 'string', 'max:30'],
        ]);

        $payload = [
            'can_homestay_id' => $validated['can_homestay_id'],
            'ngay_bat_dau' => $validated['ngay_bat_dau'],
            'ngay_ket_thuc' => $validated['ngay_ket_thuc'],
            'ly_do' => $validated['ly_do'] ?? null,
            'trang_thai' => $validated['trang_thai'] ?? 'dang_len_lich',
        ];

        if (isset($validated['id'])) {
            $maintenance = Maintenance::query()->findOrFail($validated['id']);
            $maintenance->update($payload);
            $maintenance->refresh();
        } else {
            $maintenance = Maintenance::query()->create($payload);
        }

        Maintenance::syncStatuses();
        $maintenance->refresh();

        return response()->json(['data' => $maintenance]);
    }

    public function deleteMaintenance(int $id): JsonResponse
    {
        Maintenance::query()->findOrFail($id)->delete();

        return response()->json(['deleted' => true]);
    }
}
