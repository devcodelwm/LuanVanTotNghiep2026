<?php

namespace App\Http\Resources;

use App\Services\ImageStorageService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

class BookingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $imageStorage = app(ImageStorageService::class);
        $details = $this->details->map(fn ($detail) => [
            'can_homestay_id' => $detail->can_homestay_id,
            'ten_can' => $detail->unit?->ten_can,
            'loai_homestay_id' => $detail->unit?->loai_homestay_id,
            'ten_loai' => $detail->unit?->type?->ten_loai,
            'don_gia' => (int) $detail->don_gia_binh_quan,
            'gia_goc_mot_dem' => (int) ($detail->unit?->type?->gia_goc ?? 0),
            'tong_tien_goc' => (int) $detail->tong_tien_goc,
            'phu_thu_cuoi_tuan' => (int) $detail->phu_thu_cuoi_tuan,
            'phu_thu_ngay_le' => (int) $detail->phu_thu_ngay_le,
            'weekendSurchargeTotal' => (int) $detail->phu_thu_cuoi_tuan,
            'holidaySurchargeTotal' => (int) $detail->phu_thu_ngay_le,
            'thanh_tien' => (int) $detail->thanh_tien,
            'so_dem' => (int) $detail->so_dem,
        ])->values()->all();

        $firstDetail = $this->details->first();
        $firstUnit = $firstDetail?->unit;
        $firstType = $firstUnit?->type;
        $roomCodes = collect($details)->pluck('ten_can')->filter()->values();
        $roomName = $details === []
            ? 'Đơn đặt phòng'
            : ($roomCodes->count() > 1 ? $roomCodes->join(', ') : ($firstType?->ten_loai ? "{$firstType->ten_loai} - {$firstUnit?->ten_can}" : $roomCodes->first()));
        $review = $this->reviews->sortByDesc('id')->first();

        return [
            'code' => $this->ma_don,
            'roomName' => $roomName,
            'roomImage' => $imageStorage->url($firstUnit?->images?->first()?->duong_dan) ?? '',
            'roomId' => count($details) > 1 ? 'cart' : $firstUnit?->id,
            'customerName' => $this->ho_ten_khach,
            'customerPhone' => $this->so_dien_thoai_khach,
            'customerEmail' => $this->email_khach,
            'userEmail' => $this->user?->email ?? $this->email_khach,
            'checkIn' => optional($this->ngay_nhan)->toDateString(),
            'checkOut' => optional($this->ngay_tra)->toDateString(),
            'nights' => (int) $this->so_dem,
            'guests' => (int) $this->so_khach,
            'subtotal' => (int) $this->tong_tien_goc,
            'weekendSurcharge' => (int) $this->phu_thu_cuoi_tuan,
            'holidaySurcharge' => (int) $this->phu_thu_ngay_le,
            'totalPrice' => (int) $this->tong_thanh_toan,
            'couponDiscount' => (int) $this->tien_giam,
            'vatAmount' => (int) $this->thue_vat,
            'depositPct' => (int) $this->phan_tram_coc,
            'depositPaid' => (int) $this->tien_da_coc,
            'paymentMethod' => $this->phuong_thuc_thanh_toan,
            'status' => $this->frontendStatus($this->trang_thai),
            'bookingType' => $this->kieu_dat,
            'arrivalTime' => $this->gio_nhan_tra,
            'refundInfo' => $this->thong_tin_hoan_coc,
            'cancelTargetStatus' => $this->trang_thai_huy_muc_tieu,
            'cancelRefundEligible' => (bool) $this->duoc_hoan_coc,
            'cancelRefundAmount' => (int) $this->so_tien_hoan_coc,
            'cancelPolicyDays' => $this->so_ngay_chinh_sach_huy,
            'reviewViolated' => (bool) ($this->danh_gia_vi_pham || $review?->vi_pham),
            'is_onsite' => (bool) $this->dat_tai_quay,
            'onsite' => (bool) $this->dat_tai_quay,
            'couponCode' => $this->coupon?->ma ?? '',
            'createdAt' => optional($this->thoi_gian_dat ?? $this->created_at)->toISOString(),
            'nationality' => $this->quoc_tich,
            'notes' => $this->ghi_chu,
            'review' => $review ? [
                'id' => $review->id,
                'rating' => (int) $review->so_sao,
                'stars' => (int) $review->so_sao,
                'comment' => $review->noi_dung ?? '',
                'image' => $imageStorage->url($review->images->first()?->duong_dan),
                'images' => $review->images
                    ->map(fn ($image) => $imageStorage->url($image->duong_dan))
                    ->filter()
                    ->values()
                    ->all(),
                'date' => optional($review->ngay_danh_gia ?? $review->created_at)->toISOString(),
            ] : null,
            'chi_tiet_don_dat' => $details,
        ];
    }

    private function frontendStatus(?string $status): string
    {
        $normalized = Str::lower(trim((string) $status));
        if (in_array($normalized, [
            'cho_thanh_toan', 'cho_xac_nhan', 'pending', 'chờ thanh toán', 'chờ xác nhận',
            'het_han_thanh_toan', 'payment_expired', 'hết hạn thanh toán',
        ], true)) {
            return $this->ngay_tra && $this->ngay_tra->lessThanOrEqualTo(now('Asia/Ho_Chi_Minh')->startOfDay())
                ? 'Hoàn thành'
                : 'Đã xác nhận';
        }

        return match ($normalized) {
            'da_xac_nhan', 'confirmed', 'đã xác nhận' => 'Đã xác nhận',
            'hoan_thanh', 'completed', 'hoàn thành' => 'Hoàn thành',
            'dang_yeu_cau_huy', 'dang_yeu_cau_huy_don', 'cancel_requested', 'đang yêu cầu hủy đơn' => 'Đang yêu cầu hủy đơn',
            'da_huy_hoan_coc', 'cancelled_refunded', 'đã hủy (hoàn cọc)' => 'Đã hủy (Hoàn cọc)',
            'da_huy_khong_hoan_coc', 'cancelled_not_refunded', 'da_huy', 'đã hủy (không hoàn cọc)' => 'Đã hủy (Không hoàn cọc)',
            'thanh_toan_that_bai', 'payment_failed' => 'Thanh toán thất bại',
            default => $status ?: 'Đã xác nhận',
        };
    }
}
