<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Coupon;
use App\Models\HomestayUnit;
use App\Models\User;
use App\Models\RoomHold;
use App\Models\SePayTransaction;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BookingService
{
    private const RELATIONS = [
        'user', 'coupon', 'details.unit.type', 'details.unit.images',
        'reviews.images', 'reviews.user', 'reviews.unit', 'reviews.units.type',
    ];

    public function __construct(
        private readonly IdentityService $identity,
        private readonly RoomAvailabilityService $availability,
        private readonly BookingNotificationService $notifications,
    ) {}

    public function list(?string $email = null, ?User $actor = null): Collection
    {
        $this->availability->expirePendingPayments();
        Booking::query()
            ->whereIn('trang_thai', ['da_xac_nhan', 'confirmed', 'Đã xác nhận'])
            ->whereDate('ngay_tra', '<=', now(IdentityService::TIMEZONE)->toDateString())
            ->update(['trang_thai' => 'hoan_thanh']);

        $query = Booking::query()
            ->with(self::RELATIONS)
            ->whereNotIn('trang_thai', [
                'cho_thanh_toan', 'Chờ thanh toán', 'cho_xac_nhan', 'Chờ xác nhận', 'pending',
                'het_han_thanh_toan', 'Hết hạn thanh toán', 'payment_expired',
            ])
            ->latest('id');
        $isStaff = $actor && in_array($this->identity->frontendRole($actor->role?->ma_vai_tro), ['admin', 'manager'], true);
        if ($actor && ! $isStaff) {
            $query->where('nguoi_dung_id', $actor->id);
        } elseif ($actor && $email && Str::lower(trim($email)) === Str::lower(trim($actor->email))) {
            // The user's own booking page must use the account owner, even for admin/manager.
            // The recipient email can be different when the booking was made for someone else.
            $query->where('nguoi_dung_id', $actor->id);
        } elseif ($email) {
            // Staff may still query bookings by recipient email for management purposes.
            $query->where('email_khach', Str::lower(trim($email)));
        }

        return $query->get();
    }

    public function replace(string $email, array $payloads, ?User $actor = null): Collection
    {
        $isStaff = $actor && in_array($this->identity->frontendRole($actor->role?->ma_vai_tro), ['admin', 'manager'], true);
        $user = $isStaff ? $this->identity->userByEmailOrCreate($email) : ($actor ?: $this->identity->userByEmailOrCreate($email));
        $existingStatuses = Booking::query()
            ->where('nguoi_dung_id', $user->id)
            ->pluck('trang_thai', 'ma_don')
            ->all();
        $cancelledCodes = [];

        DB::transaction(function () use ($user, $payloads, $existingStatuses, &$cancelledCodes): void {
            Booking::query()
                ->where('nguoi_dung_id', $user->id)
                ->get()
                ->each(fn (Booking $booking) => $booking->delete());

            foreach (array_reverse($payloads) as $payload) {
                if (! is_array($payload)) {
                    continue;
                }

                $booking = $this->persist($payload, $payload['customerEmail'] ?? null, $user);
                if ($this->isCancellationApproved($booking->trang_thai)
                    && ! $this->isCancellationApproved($existingStatuses[$booking->ma_don] ?? null)) {
                    $cancelledCodes[] = $booking->ma_don;
                }
            }
        });

        if ($cancelledCodes !== []) {
            Booking::query()->with(self::RELATIONS)
                ->whereIn('ma_don', array_values(array_unique($cancelledCodes)))
                ->get()
                ->each(fn (Booking $booking) => $this->notifications->cancellationAfterResponse($booking));
        }

        return Booking::query()->with(self::RELATIONS)
            ->where('nguoi_dung_id', $user->id)
            ->latest('id')->get();
    }

    public function create(array $payload, ?User $actor = null): array
    {
        $email = Str::lower(trim($payload['customerEmail']));
        $requestKey = $payload['requestId'] ?? null;
        $holdToken = $payload['holdToken'] ?? null;
        $isOnsite = (bool) ($payload['is_onsite'] ?? $payload['onsite'] ?? $payload['createdByManager'] ?? false);
        $checkIn = $this->identity->dateOnly($payload['checkIn'] ?? null);
        $checkOut = $this->identity->dateOnly($payload['checkOut'] ?? null);
        $unitIds = collect($payload['chi_tiet_don_dat'])->pluck('can_homestay_id')
            ->map(fn ($id) => (int) $id)->unique()->sort()->values()->all();

        if ($requestKey) {
            $existing = Booking::query()->where('request_key', $requestKey)->first();
            if ($existing) {
                return [$existing->load(self::RELATIONS), false, true];
            }
        }

        [$booking, $generatedPassword] = DB::transaction(function () use ($payload, $actor, $email, $requestKey, $holdToken, $checkIn, $checkOut, $unitIds, $isOnsite): array {
            HomestayUnit::query()->whereIn('id', $unitIds)->orderBy('id')->lockForUpdate()->get();
            $this->availability->assertBookable($unitIds, $checkIn, $checkOut, $holdToken);

            // A signed-in customer who books for someone else keeps the order
            // on their own account; the other person's email is only used for
            // the booking/confirmation recipient. A new account is created
            // only for guest bookings or manager-created onsite bookings.
            [$owner, $accountCreated, $generatedPassword] = $isOnsite || ! $actor
                ? $this->identity->userByEmailOrCreateForBooking($email, $payload['customerName'] ?? null)
                : [$actor, false, null];
            $booking = $this->persist($payload, $email, $owner);
            if ($requestKey) {
                $booking->update(['request_key' => $requestKey]);
            }

            $this->availability->release($holdToken);

            return [$booking, $accountCreated ? $generatedPassword : null];
        });

        $booking->load(self::RELATIONS);
        if ($generatedPassword !== null && ! $isOnsite) {
            $this->notifications->rememberGeneratedPassword($booking, $generatedPassword);
        }
        // Onsite bookings do not go through the SePay callback. Send one
        // confirmation immediately, including credentials only for a newly
        // created customer account.
        if ($isOnsite) {
            $this->notifications->confirmationAfterResponse($booking, $generatedPassword);
        }
        return [$booking, $generatedPassword !== null, false];
    }

    public function cancelPendingPayment(string $bookingCode, string $customerEmail): bool
    {
        return DB::transaction(function () use ($bookingCode, $customerEmail): bool {
            $booking = Booking::query()
                ->where('ma_don', trim($bookingCode))
                ->whereRaw('LOWER(email_khach) = ?', [Str::lower(trim($customerEmail))])
                ->lockForUpdate()
                ->first();

            if (! $booking || (int) $booking->tien_da_coc > 0 || ! in_array($booking->trang_thai, [
                'cho_thanh_toan', 'cho_xac_nhan', 'pending', 'Chờ thanh toán', 'Chờ xác nhận',
            ], true)) {
                return false;
            }

            if ($booking->hold_token) {
                RoomHold::query()->where('hold_token', $booking->hold_token)->delete();
            }

            $booking->delete();
            return true;
        });
    }

    public function markPaymentFailed(string $bookingCode, string $customerEmail): bool
    {
        return DB::transaction(function () use ($bookingCode, $customerEmail): bool {
            $booking = Booking::query()
                ->where('ma_don', trim($bookingCode))
                ->whereRaw('LOWER(email_khach) = ?', [Str::lower(trim($customerEmail))])
                ->lockForUpdate()
                ->first();

            if (! $booking || (int) $booking->tien_da_coc > 0 || ! in_array($booking->trang_thai, [
                'cho_thanh_toan', 'cho_xac_nhan', 'pending', 'Chờ thanh toán', 'Chờ xác nhận',
            ], true)) {
                return false;
            }

            if ($booking->hold_token) {
                RoomHold::query()->where('hold_token', $booking->hold_token)->delete();
            }

            $booking->update(['trang_thai' => 'thanh_toan_that_bai']);

            // A browser return with status=error does not contain a SePay
            // transaction id. Keep an idempotent local failure record so the
            // booking and the payment history remain auditable.
            $depositAmount = (int) round(
                ((int) $booking->tong_thanh_toan * (int) $booking->phan_tram_coc) / 100
            );
            SePayTransaction::query()->firstOrCreate(
                ['ma_giao_dich' => 'RETURN-FAILED-'.$booking->ma_don],
                [
                    'don_dat_can_id' => $booking->id,
                    'ma_don_sepay' => $booking->ma_don,
                    'loai_thong_bao' => 'CHECKOUT_FAILED',
                    'trang_thai' => 'giao_dich_that_bai',
                    'so_tien' => $depositAmount,
                    'tien_te' => 'VND',
                    'payload' => [
                        'source' => 'sepay_return',
                        'status' => 'error',
                        'booking_code' => $booking->ma_don,
                    ],
                ]
            );

            return true;
        });
    }

    public function persist(array $payload, ?string $email, ?User $user = null): Booking
    {
        $email = Str::lower(trim((string) ($email ?: $payload['customerEmail'] ?? $payload['userEmail'] ?? 'guest@homer.com')));
        $user ??= $this->identity->userByEmailOrCreate($email, $payload['customerName'] ?? null);
        $checkIn = $this->identity->dateOnly($payload['checkIn'] ?? $payload['checkin'] ?? now(IdentityService::TIMEZONE));
        $checkOut = $this->identity->dateOnly($payload['checkOut'] ?? $payload['checkout'] ?? now(IdentityService::TIMEZONE)->addDay());
        $nights = max(1, (int) ($payload['nights'] ?? Carbon::parse($checkIn)->diffInDays(Carbon::parse($checkOut)) ?: 1));
        $code = $payload['code'] ?? ('HM-'.now(IdentityService::TIMEZONE)->format('ymdHis').random_int(10, 99));
        $subtotal = max(0, (int) ($payload['subtotal'] ?? $payload['baseTotal'] ?? $payload['grandTotal'] ?? $payload['totalPrice'] ?? 0));
        $weekend = max(0, (int) ($payload['weekendSurcharge'] ?? $payload['weekendSurchargeTotal'] ?? $payload['phu_thu_cuoi_tuan'] ?? 0));
        $holiday = max(0, (int) ($payload['holidaySurcharge'] ?? $payload['holidaySurchargeTotal'] ?? $payload['phu_thu_ngay_le'] ?? 0));
        $discount = max(0, (int) ($payload['couponDiscount'] ?? $payload['discount'] ?? $payload['tien_giam'] ?? 0));
        $vat = max(0, (int) ($payload['vatAmount'] ?? $payload['vat'] ?? $payload['thue_vat'] ?? 0));
        $total = max(0, (int) ($payload['totalPrice'] ?? $payload['grandTotal'] ?? $payload['tong_thanh_toan'] ?? 0));
        $couponCode = $payload['couponCode'] ?? $payload['coupon_code'] ?? $payload['ma_giam_gia'] ?? null;
        $coupon = $couponCode ? Coupon::query()->where('ma', Str::upper(trim((string) $couponCode)))->first() : null;

        $depositPaid = max(0, (int) ($payload['depositPaid'] ?? 0));
        $status = $payload['status'] ?? ($depositPaid > 0 ? 'da_xac_nhan' : 'cho_thanh_toan');

        $booking = Booking::query()->updateOrCreate(['ma_don' => $code], [
            'hold_token' => $payload['holdToken'] ?? null,
            'nguoi_dung_id' => $user->id,
            'ma_giam_gia_id' => $coupon?->id,
            'ho_ten_khach' => trim((string) ($payload['customerName'] ?? $user->ho_ten)),
            'email_khach' => $email,
            'so_dien_thoai_khach' => (string) ($payload['customerPhone'] ?? $user->so_dien_thoai ?? '0000000000'),
            'quoc_tich' => $payload['nationality'] ?? $user->quoc_tich,
            'ghi_chu' => $payload['notes'] ?? null,
            'ngay_nhan' => $checkIn,
            'ngay_tra' => $checkOut,
            'so_dem' => $nights,
            'so_khach' => max(1, (int) ($payload['guests'] ?? 1)),
            'tong_tien_goc' => $subtotal ?: $total,
            'phu_thu_cuoi_tuan' => $weekend,
            'phu_thu_ngay_le' => $holiday,
            'tien_giam' => $discount,
            'thue_vat' => $vat,
            'tong_thanh_toan' => $total,
            'phan_tram_coc' => max(0, min(100, (int) ($payload['depositPct'] ?? 30))),
            'tien_da_coc' => $depositPaid,
            'phuong_thuc_thanh_toan' => $payload['paymentMethod'] ?? null,
            'trang_thai' => $status,
            'kieu_dat' => $payload['bookingType'] ?? null,
            'gio_nhan_tra' => $payload['arrivalTime'] ?? null,
            'thong_tin_hoan_coc' => $payload['refundInfo'] ?? null,
            'trang_thai_huy_muc_tieu' => $payload['cancelTargetStatus'] ?? null,
            'duoc_hoan_coc' => (bool) ($payload['cancelRefundEligible'] ?? false),
            'so_tien_hoan_coc' => max(0, (int) ($payload['cancelRefundAmount'] ?? 0)),
            'so_ngay_chinh_sach_huy' => isset($payload['cancelPolicyDays']) ? max(0, (int) $payload['cancelPolicyDays']) : null,
            'danh_gia_vi_pham' => (bool) ($payload['reviewViolated'] ?? false),
            'dat_tai_quay' => (bool) ($payload['createdByManager'] ?? $payload['is_onsite'] ?? $payload['onsite'] ?? false),
            'thoi_gian_dat' => $this->identity->dateTime($payload['createdAt'] ?? now(IdentityService::TIMEZONE)),
        ]);

        $booking->details()->delete();
        foreach (($payload['chi_tiet_don_dat'] ?? []) as $detail) {
            if (! is_array($detail)) {
                continue;
            }

            $unitId = (int) ($detail['can_homestay_id'] ?? $detail['canId'] ?? $detail['id'] ?? 0);
            if (! $unitId || ! HomestayUnit::query()->whereKey($unitId)->exists()) {
                continue;
            }

            $detailNights = max(1, (int) ($detail['so_dem'] ?? $nights));
            $lineTotal = max(0, (int) ($detail['thanh_tien'] ?? $detail['total'] ?? 0));
            $booking->details()->create([
                'can_homestay_id' => $unitId,
                'so_dem' => $detailNights,
                'don_gia_binh_quan' => max(0, (int) ($detail['don_gia'] ?? $detail['unitPrice'] ?? ($lineTotal / $detailNights))),
                'tong_tien_goc' => $lineTotal,
                'phu_thu_cuoi_tuan' => max(0, (int) ($detail['phu_thu_cuoi_tuan'] ?? $detail['weekendSurcharge'] ?? $detail['weekendSurchargeTotal'] ?? 0)),
                'phu_thu_ngay_le' => max(0, (int) ($detail['phu_thu_ngay_le'] ?? $detail['holidaySurcharge'] ?? $detail['holidaySurchargeTotal'] ?? 0)),
                'thanh_tien' => $lineTotal,
            ]);
        }

        return $booking;
    }

    private function isCancellationApproved(?string $status): bool
    {
        $value = Str::lower(Str::ascii(trim((string) $status)));

        return in_array($value, [
            'da huy',
            'da huy (hoan coc)',
            'da huy (khong hoan coc)',
            'da huy (hoan tien)',
            'da_huy',
            'da_huy_hoan_coc',
            'da_huy_khong_hoan_coc',
            'cancelled',
            'cancelled_refunded',
            'cancelled_not_refunded',
        ], true);
    }
}
