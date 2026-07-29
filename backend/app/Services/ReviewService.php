<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\HomestayUnit;
use App\Models\Review;
use App\Models\ReviewImage;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ReviewService
{
    private const RELATIONS = ['images', 'booking.details.unit.type', 'user', 'unit.type', 'units.type'];

    public function __construct(
        private readonly IdentityService $identity,
        private readonly ImageStorageService $imageStorage
    ) {}

    public function all(): Collection
    {
        return Review::query()->with(self::RELATIONS)->latest('id')->get();
    }

    public function replace(array $reviews): Collection
    {
        $oldImagePaths = ReviewImage::query()->pluck('duong_dan');

        DB::transaction(function () use ($reviews): void {
            DB::table('danh_gia_can_homestay')->delete();
            ReviewImage::query()->delete();
            Review::query()->delete();

            foreach ($reviews as $payload) {
                if (is_array($payload)) {
                    $this->persistManaged($payload);
                }
            }
        });

        $keptManagedPaths = ReviewImage::query()->pluck('duong_dan')
            ->map(fn ($path) => $this->imageStorage->managedPath($path))
            ->filter()
            ->unique();
        $this->imageStorage->deleteMany($oldImagePaths->filter(function ($path) use ($keptManagedPaths) {
            $managedPath = $this->imageStorage->managedPath($path);

            return $managedPath !== null && ! $keptManagedPaths->contains($managedPath);
        }));

        return $this->all();
    }

    public function delete(Review $review): void
    {
        $booking = $review->booking;
        $imagePaths = $review->images()->pluck('duong_dan');

        DB::transaction(function () use ($review, $booking): void {
            $review->units()->detach();
            $review->images()->delete();
            $review->delete();

            if ($booking) {
                // A deleted review is treated as a community-violation
                // decision. The booking must not be reviewable again.
                $booking->update(['danh_gia_vi_pham' => true]);
            }
        });

        $this->imageStorage->deleteMany($imagePaths);
    }

    public function persistForUser(array $payload, User $actor): Review
    {
        $booking = Booking::query()
            ->with(['details', 'reviews'])
            ->where('ma_don', $payload['bookingCode'] ?? '')
            ->firstOrFail();

        $ownsBooking = (int) $booking->nguoi_dung_id === (int) $actor->id
            || Str::lower((string) $booking->email_khach) === Str::lower((string) $actor->email);
        abort_unless($ownsBooking, 403, 'Khong co quyen danh gia don dat phong nay.');

        $existing = $booking->reviews->sortByDesc('id')->first();
        $bookingUnitIds = $booking->details->pluck('can_homestay_id')->filter()->unique()->values()->all();
        $safePayload = $payload;
        unset(
            $safePayload['locked'],
            $safePayload['isLocked'],
            $safePayload['reviewViolated'],
            $safePayload['violation'],
            $safePayload['roomId'],
            $safePayload['canId'],
            $safePayload['roomIds'],
            $safePayload['canIds']
        );
        $safePayload['id'] = $existing?->id;
        $safePayload['email'] = $actor->email;
        $safePayload['name'] = $actor->ho_ten;
        $safePayload['canIds'] = $bookingUnitIds;
        $safePayload['locked'] = false;
        $safePayload['reviewViolated'] = (bool) $existing?->vi_pham;

        return $this->persistManaged($safePayload);
    }

    public function persistManaged(array $payload): Review
    {
        $booking = ! empty($payload['bookingCode'])
            ? Booking::query()->where('ma_don', $payload['bookingCode'])->first()
            : null;
        abort_unless(
            $booking,
            422,
            'Không thể lưu đánh giá khi chưa có mã đơn đặt phòng hợp lệ.'
        );

        $user = ! empty($payload['email'])
            ? $this->identity->userByEmailOrCreate($payload['email'], $payload['name'] ?? null)
            : null;
        $unitIds = collect($payload['canIds'] ?? [])
            ->merge($payload['roomIds'] ?? [])
            ->push($payload['roomId'] ?? null)
            ->push($payload['canId'] ?? null)
            ->merge($booking?->details?->pluck('can_homestay_id') ?? [])
            ->filter(fn ($id) => is_numeric($id))->map(fn ($id) => (int) $id)
            ->filter(fn ($id) => $id > 0)->unique()
            ->filter(fn ($id) => HomestayUnit::query()->whereKey($id)->exists())->values();

        $data = [
            'don_dat_can_id' => $booking?->id,
            'nguoi_dung_id' => $user?->id,
            'can_homestay_id' => $unitIds->first(),
            'so_sao' => max(1, min(5, (int) ($payload['stars'] ?? $payload['rating'] ?? 5))),
            'noi_dung' => $payload['comment'] ?? '',
            'bi_khoa' => (bool) ($payload['locked'] ?? $payload['isLocked'] ?? false),
            'vi_pham' => (bool) ($payload['reviewViolated'] ?? $payload['violation'] ?? false),
            'ngay_danh_gia' => $this->identity->dateTime($payload['date'] ?? now(IdentityService::TIMEZONE)),
        ];

        $review = is_numeric($payload['id'] ?? null)
            ? Review::query()->updateOrCreate(['id' => (int) $payload['id']], $data)
            : Review::query()->updateOrCreate(
                ['don_dat_can_id' => $booking->id, 'nguoi_dung_id' => $user?->id],
                $data
            );

        $booking?->update(['danh_gia_vi_pham' => $data['vi_pham']]);
        $review->units()->sync($unitIds->all());
        $oldImagePaths = $review->images()->pluck('duong_dan');
        $newImagePaths = collect($payload['images'] ?? [])
            ->push($payload['image'] ?? null)
            ->map(fn ($image) => $this->imageStorage->normalizeReference($image))
            ->filter()
            ->unique()
            ->take(6)
            ->values();

        $review->images()->delete();
        $newImagePaths->each(fn ($image, $index) => $review->images()->create([
            'duong_dan' => $image,
            'thu_tu' => $index + 1,
        ]));

        $keptManagedPaths = $newImagePaths
            ->map(fn ($path) => $this->imageStorage->managedPath($path))
            ->filter()
            ->unique();
        $removedImagePaths = $oldImagePaths->filter(function ($path) use ($keptManagedPaths) {
            $managedPath = $this->imageStorage->managedPath($path);

            return $managedPath !== null && ! $keptManagedPaths->contains($managedPath);
        })->values();

        DB::afterCommit(fn () => $this->imageStorage->deleteMany($removedImagePaths));

        return $review->load(self::RELATIONS);
    }
}
