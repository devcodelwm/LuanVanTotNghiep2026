<?php

namespace App\Services;

use App\Models\BookingDetail;
use App\Models\Booking;
use App\Models\HomestayUnit;
use App\Models\Maintenance;
use App\Models\RoomHold;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RoomAvailabilityService
{
    public const HOLD_MINUTES = 10;

    public const PAYMENT_PENDING_MINUTES = 10;

    private const PAYMENT_PENDING_STATUSES = [
        'cho_thanh_toan',
        'Chờ thanh toán',
        'cho_xac_nhan',
        'Chờ xác nhận',
        'pending',
    ];

    private const CANCELLED_STATUSES = [
        'da_huy',
        'cancelled',
        'cancelled_refunded',
        'cancelled_not_refunded',
        'da_huy_hoan_coc',
        'da_huy_khong_hoan_coc',
        'Đã hủy',
        'Đã hủy (Hoàn cọc)',
        'Đã hủy (Không hoàn cọc)',
        'het_han_thanh_toan',
        'Hết hạn thanh toán',
        'thanh_toan_that_bai',
        'Thanh toán thất bại',
        'thanh toán thất bại',
        'payment_failed',
        'giao_dich_that_bai',
        'Giao dịch thất bại',
    ];

    public function statuses(array $unitIds, string $checkIn, string $checkOut, ?string $holdToken = null): array
    {
        $this->expirePendingPayments();
        $this->purgeExpiredHolds();

        return collect($unitIds)->mapWithKeys(function ($unitId) use ($checkIn, $checkOut, $holdToken): array {
            $unitId = (int) $unitId;
            $conflict = $this->firstConflict($unitId, $checkIn, $checkOut, $holdToken);

            return [$unitId => $conflict ?: ['status' => 'available']];
        })->all();
    }

    public function calendar(int $unitId, string $from, string $to, ?string $holdToken = null): array
    {
        $this->expirePendingPayments();
        $this->purgeExpiredHolds();

        $booked = BookingDetail::query()
            ->where('can_homestay_id', $unitId)
            ->whereHas('booking', fn ($query) => $query
                ->where('ngay_nhan', '<', $to)
                ->where('ngay_tra', '>', $from)
                ->whereNotIn('trang_thai', self::CANCELLED_STATUSES))
            ->with('booking:id,ngay_nhan,ngay_tra')
            ->get()
            ->pluck('booking')
            ->filter()
            ->unique('id')
            ->map(fn ($booking): array => [
                'start' => $booking->ngay_nhan->toDateString(),
                'end' => $booking->ngay_tra->toDateString(),
            ])
            ->values()
            ->all();

        $maintenance = Maintenance::query()
            ->where('can_homestay_id', $unitId)
            ->whereIn('trang_thai', ['dang_len_lich', 'dang_bao_tri'])
            ->where('ngay_bat_dau', '<', $to)
            ->where('ngay_ket_thuc', '>', $from)
            ->get(['ngay_bat_dau', 'ngay_ket_thuc'])
            ->map(fn (Maintenance $row): array => [
                'start' => Carbon::parse($row->ngay_bat_dau)->toDateString(),
                'end' => Carbon::parse($row->ngay_ket_thuc)->toDateString(),
            ])
            ->values()
            ->all();

        $held = RoomHold::query()
            ->where('can_homestay_id', $unitId)
            ->where('het_han_luc', '>', now())
            ->where('ngay_nhan', '<', $to)
            ->where('ngay_tra', '>', $from)
            ->when($holdToken, fn ($query) => $query->where('hold_token', '!=', $holdToken))
            ->get(['ngay_nhan', 'ngay_tra', 'het_han_luc'])
            ->map(fn (RoomHold $row): array => [
                'start' => Carbon::parse($row->ngay_nhan)->toDateString(),
                'end' => Carbon::parse($row->ngay_tra)->toDateString(),
                'heldUntil' => Carbon::parse($row->het_han_luc)->toISOString(),
            ])
            ->values()
            ->all();

        return compact('booked', 'maintenance', 'held');
    }

    public function createHold(array $unitIds, string $checkIn, string $checkOut, string $holdToken): array
    {
        $this->expirePendingPayments();
        $unitIds = collect($unitIds)->map(fn ($id) => (int) $id)->filter()->unique()->sort()->values()->all();
        $expiresAt = now()->addMinutes(self::HOLD_MINUTES);

        DB::transaction(function () use ($unitIds, $checkIn, $checkOut, $holdToken, $expiresAt): void {
            $this->purgeExpiredHolds();
            HomestayUnit::query()->whereIn('id', $unitIds)->orderBy('id')->lockForUpdate()->get();

            $this->assertBookable($unitIds, $checkIn, $checkOut, $holdToken);

            RoomHold::query()->where('hold_token', $holdToken)->whereNotIn('can_homestay_id', $unitIds)->delete();

            foreach ($unitIds as $unitId) {
                RoomHold::query()->updateOrCreate(
                    ['hold_token' => $holdToken, 'can_homestay_id' => $unitId],
                    ['ngay_nhan' => $checkIn, 'ngay_tra' => $checkOut, 'het_han_luc' => $expiresAt]
                );
            }
        });

        return [
            'holdToken' => $holdToken,
            'unitIds' => $unitIds,
            'expiresAt' => $expiresAt->toISOString(),
            'expiresInMinutes' => self::HOLD_MINUTES,
        ];
    }

    public function assertBookable(array $unitIds, string $checkIn, string $checkOut, ?string $holdToken = null): void
    {
        $this->expirePendingPayments();

        foreach ($unitIds as $unitId) {
            $conflict = $this->firstConflict((int) $unitId, $checkIn, $checkOut, $holdToken);

            if ($conflict) {
                throw ValidationException::withMessages([
                    'booking' => "Can homestay #{$unitId} khong con kha dung trong khoang ngay da chon.",
                    'unavailableUnitId' => (string) $unitId,
                    'availabilityStatus' => $conflict['status'],
                ]);
            }
        }
    }

    public function release(?string $holdToken): void
    {
        if ($holdToken) {
            RoomHold::query()->where('hold_token', $holdToken)->delete();
        }
    }

    public function expirePendingPayments(): int
    {
        $cutoff = now()->subMinutes(self::PAYMENT_PENDING_MINUTES);

        $expired = Booking::query()
            ->whereIn('trang_thai', self::PAYMENT_PENDING_STATUSES)
            ->where('tien_da_coc', '<=', 0)
            ->where(function ($query) use ($cutoff): void {
                $query->where('thoi_gian_dat', '<=', $cutoff)
                    ->orWhere(function ($fallback) use ($cutoff): void {
                        $fallback->whereNull('thoi_gian_dat')->where('created_at', '<=', $cutoff);
                    });
            })
            ->get(['id', 'hold_token']);

        if ($expired->isEmpty()) {
            return 0;
        }

        return DB::transaction(function () use ($expired): int {
            $holdTokens = $expired->pluck('hold_token')->filter()->values();

            if ($holdTokens->isNotEmpty()) {
                RoomHold::query()->whereIn('hold_token', $holdTokens)->delete();
            }

            // Keep the booking for history, but mark payment failure and
            // release its temporary room hold so the dates become available.
            return Booking::query()
                ->whereIn('id', $expired->pluck('id'))
                ->update(['trang_thai' => 'thanh_toan_that_bai']);
        });
    }

    private function firstConflict(int $unitId, string $checkIn, string $checkOut, ?string $holdToken): ?array
    {
        $booked = BookingDetail::query()
            ->where('can_homestay_id', $unitId)
            ->whereHas('booking', fn ($query) => $query
                ->where('ngay_nhan', '<', $checkOut)
                ->where('ngay_tra', '>', $checkIn)
                ->whereNotIn('trang_thai', self::CANCELLED_STATUSES))
            ->exists();

        if ($booked) {
            return ['status' => 'booked'];
        }

        $maintenance = Maintenance::query()
            ->where('can_homestay_id', $unitId)
            ->whereIn('trang_thai', ['dang_len_lich', 'dang_bao_tri'])
            ->where('ngay_bat_dau', '<', $checkOut)
            ->where('ngay_ket_thuc', '>', $checkIn)
            ->exists();

        if ($maintenance) {
            return ['status' => 'maintenance'];
        }

        $hold = RoomHold::query()
            ->where('can_homestay_id', $unitId)
            ->where('het_han_luc', '>', now())
            ->where('ngay_nhan', '<', $checkOut)
            ->where('ngay_tra', '>', $checkIn)
            ->when($holdToken, fn ($query) => $query->where('hold_token', '!=', $holdToken))
            ->orderBy('het_han_luc')
            ->first();

        if ($hold) {
            return [
                'status' => 'held',
                'heldUntil' => Carbon::parse($hold->het_han_luc)->toISOString(),
            ];
        }

        return null;
    }

    private function purgeExpiredHolds(): void
    {
        RoomHold::query()->where('het_han_luc', '<=', now())->delete();
    }
}
