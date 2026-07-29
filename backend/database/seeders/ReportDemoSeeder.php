<?php

namespace Database\Seeders;

use App\Models\Booking;
use App\Models\Coupon;
use App\Models\Holiday;
use App\Models\HomestayUnit;
use App\Models\Maintenance;
use App\Models\MonthlyPriceAdjustment;
use App\Models\Review;
use App\Models\ReviewImage;
use App\Models\Role;
use App\Models\SePayTransaction;
use App\Models\User;
use App\Services\BookingPriceService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ReportDemoSeeder extends Seeder
{
    private const PASSWORD = 'Demo@123';

    public function run(): void
    {
        $guestRole = Role::query()->where('ma_vai_tro', 'khach')->firstOrFail();
        $units = HomestayUnit::query()
            ->with(['type', 'primaryImage'])
            ->where('trang_thai', 'hoat_dong')
            ->whereHas('type')
            ->orderBy('id')
            ->get();

        if ($units->count() < 4) {
            throw new \RuntimeException('Cần ít nhất 4 căn đang hoạt động để tạo dữ liệu demo.');
        }

        DB::transaction(function () use ($guestRole, $units): void {
            $this->normalizeExistingPeople();
            $users = $this->seedUsers($guestRole->id);
            $reviewers = $this->seedReviewUsers($guestRole->id);
            $coupons = $this->seedCoupons();
            $this->seedHolidays();
            $this->configureMonthlyPrices();
            $this->seedMaintenance($units);
            $priceService = app(BookingPriceService::class);

            $orders = [
                ['DEMO-260213-LAN', 0, 0, '2026-02-13', '2026-02-15', 2, 'DEMO10', 'hoan_thanh', 5, 'Phòng sạch sẽ, đúng như hình. Nhân viên hỗ trợ nhận phòng rất nhanh và thân thiện.'],
                ['DEMO-260306-MINH', 1, 3, '2026-03-06', '2026-03-09', 4, 'STAY3N15', 'hoan_thanh', 5, 'Không gian yên tĩnh, nội thất đẹp và đầy đủ tiện nghi. Gia đình mình rất hài lòng.'],
                ['DEMO-260410-THAO', 2, 5, '2026-04-10', '2026-04-12', 2, 'GIAM200K', 'hoan_thanh', 4, 'Bungalow thoáng và riêng tư, khuôn viên nhiều cây xanh. Bữa sáng khá ngon.'],
                ['DEMO-260501-QUANG', 3, 7, '2026-05-01', '2026-05-04', 3, 'HE2026', 'hoan_thanh', 5, 'Trải nghiệm glamping rất thú vị, chăn nệm sạch và buổi tối ngắm cảnh đẹp.'],
                ['DEMO-260612-HAN', 4, 9, '2026-06-12', '2026-06-14', 6, 'VILLA500', 'hoan_thanh', 4, 'Căn rộng, phù hợp nhóm bạn. Bếp và khu sinh hoạt chung tiện lợi, sẽ quay lại.'],
                ['DEMO-260703-LAN', 0, 2, '2026-07-03', '2026-07-05', 2, 'DEMO10', 'hoan_thanh', 5, 'Vị trí thuận tiện, phòng thơm và yên tĩnh. Quy trình trả phòng rất gọn.'],
                ['DEMO-260807-MINH', 1, 4, '2026-08-07', '2026-08-09', 4, 'GIAM200K', 'da_xac_nhan', null, null],
                ['DEMO-260821-THAO', 2, 6, '2026-08-21', '2026-08-24', 2, 'STAY3N15', 'da_xac_nhan', null, null],
                ['DEMO-260904-QUANG', 3, 8, '2026-09-04', '2026-09-06', 3, 'HE2026', 'da_xac_nhan', null, null],
                ['DEMO-261016-HAN', 4, 10, '2026-10-16', '2026-10-19', 8, 'VILLA500', 'da_xac_nhan', null, null],
            ];

            foreach ($orders as $index => $data) {
                [$code, $userIndex, $unitIndex, $checkIn, $checkOut, $guests, $couponCode, $status, $stars, $comment] = $data;
                $user = $users[$userIndex];
                $unit = $units[$unitIndex % $units->count()];
                $coupon = $coupons[$couponCode];
                $price = $priceService->calculate($unit->loai_homestay_id, $checkIn, $checkOut);

                if (! $price) {
                    throw new \RuntimeException("Không tính được giá cho đơn {$code}.");
                }

                $subtotal = (int) $price['subtotalBeforeVat'];
                $discount = $this->discountAmount($coupon, $subtotal);
                $taxable = max(0, $subtotal - $discount);
                $vat = (int) round($taxable * 0.08);
                $total = $taxable + $vat;
                $deposit = (int) round($total * 0.3);
                $bookedAt = CarbonImmutable::parse($checkIn, 'Asia/Ho_Chi_Minh')->subDays(18 + $index * 2)->setTime(9 + ($index % 7), 15);

                $booking = Booking::query()->updateOrCreate(['ma_don' => $code], [
                    'request_key' => 'report-demo-'.strtolower($code),
                    'nguoi_dung_id' => $user->id,
                    'ma_giam_gia_id' => $coupon->id,
                    'ho_ten_khach' => $user->ho_ten,
                    'email_khach' => $user->email,
                    'so_dien_thoai_khach' => $user->so_dien_thoai,
                    'quoc_tich' => $user->quoc_tich,
                    'ghi_chu' => $this->noteFor($index),
                    'ngay_nhan' => $checkIn,
                    'ngay_tra' => $checkOut,
                    'so_dem' => CarbonImmutable::parse($checkIn)->diffInDays(CarbonImmutable::parse($checkOut)),
                    'so_khach' => $guests,
                    'tong_tien_goc' => (int) $price['baseTotal'],
                    'phu_thu_cuoi_tuan' => (int) $price['weekendSurchargeTotal'],
                    'phu_thu_ngay_le' => (int) $price['holidaySurchargeTotal'],
                    'tien_giam' => $discount,
                    'thue_vat' => $vat,
                    'tong_thanh_toan' => $total,
                    'phan_tram_coc' => 30,
                    'tien_da_coc' => $deposit,
                    'phuong_thuc_thanh_toan' => 'SePay - Chuyển khoản ngân hàng',
                    'trang_thai' => $status,
                    'kieu_dat' => 'tu_dat',
                    'gio_nhan_tra' => 'Nhận phòng từ 14:00 - Trả phòng trước 12:00',
                    'duoc_hoan_coc' => false,
                    'so_tien_hoan_coc' => 0,
                    'danh_gia_vi_pham' => false,
                    'dat_tai_quay' => false,
                    'thoi_gian_dat' => $bookedAt,
                ]);

                $booking->details()->delete();
                $booking->details()->create([
                    'can_homestay_id' => $unit->id,
                    'so_dem' => $price['nights'],
                    'don_gia_binh_quan' => (int) round($price['baseTotal'] / $price['nights']),
                    'tong_tien_goc' => (int) $price['baseTotal'],
                    'phu_thu_cuoi_tuan' => (int) $price['weekendSurchargeTotal'],
                    'phu_thu_ngay_le' => (int) $price['holidaySurchargeTotal'],
                    'thanh_tien' => $subtotal,
                ]);

                SePayTransaction::query()->updateOrCreate(['ma_giao_dich' => 'DEMO-TXN-'.($index + 1)], [
                    'don_dat_can_id' => $booking->id,
                    'ma_don_sepay' => $code,
                    'loai_thong_bao' => 'payment.success',
                    'trang_thai' => 'da_thanh_toan',
                    'so_tien' => $deposit,
                    'tien_te' => 'VND',
                    'payload' => [
                        'demo' => true,
                        'order_invoice_number' => $code,
                        'transaction_date' => $bookedAt->addMinutes(4)->toIso8601String(),
                        'payment_method' => 'BANK_TRANSFER',
                    ],
                ]);

                if ($status === 'hoan_thanh' && $stars !== null) {
                    $this->seedReview($booking, $user, $unit, $stars, $comment, $index);
                }
            }

            $this->seedUnitReviewHistory($units, $reviewers, $coupons, $priceService);
            $this->rebalanceUnitReviewRatings($units);
        });

        $this->command?->info('Đã chuẩn hóa hồ sơ và tạo 15 tài khoản khách demo đầy đủ thông tin.');
        $this->command?->info('Đã phân bố điểm trung bình từng căn theo các nhóm 3.0, 3.5, 4.0, 4.5, 4.8 và 5.0 sao.');
        $this->command?->info('Đã cấu hình ngày lễ năm 2026 và giá mùa vụ cho đủ 12 tháng.');
        $this->command?->info("Đã thêm lịch bảo trì tháng 08/2026 cho {$units->count()} căn đang hoạt động.");
        $this->command?->info('Mật khẩu chung của tài khoản demo: '.self::PASSWORD);
    }

    private function seedUsers(int $roleId): array
    {
        $profiles = [
            ['Nguyễn Ngọc Lan', 'demo.lan@homer.vn', '0992991982', 'Nữ', '1998-04-12', 'Việt Nam', '25 Nguyễn Thị Minh Khai, Quận 1, TP. Hồ Chí Minh'],
            ['Trần Hoàng Minh', 'demo.minh@homer.vn', '0873886290', 'Nam', '1995-09-23', 'Việt Nam', '18 Lê Duẩn, Hải Châu, Đà Nẵng'],
            ['Lê Phương Thảo', 'demo.thao@homer.vn', '0137654559', 'Nữ', '2000-01-08', 'Việt Nam', '42 Trần Phú, Nha Trang, Khánh Hòa'],
            ['Phạm Quốc Quang', 'demo.quang@homer.vn', '0764589476', 'Nam', '1992-11-17', 'Việt Nam', '105 Hai Bà Trưng, Hoàn Kiếm, Hà Nội'],
            ['Võ Gia Hân', 'demo.han@homer.vn', '0892838994', 'Nữ', '1997-06-30', 'Việt Nam', '63 Nguyễn Văn Cừ, Ninh Kiều, Cần Thơ'],
        ];

        return array_map(fn (array $profile) => User::query()->updateOrCreate(['email' => $profile[1]], [
            'vai_tro_id' => $roleId,
            'ho_ten' => $profile[0],
            'so_dien_thoai' => $profile[2],
            'gioi_tinh' => $profile[3],
            'ngay_sinh' => $profile[4],
            'quoc_tich' => $profile[5],
            'dia_chi' => $profile[6],
            'bi_khoa' => false,
            'mat_khau' => self::PASSWORD,
        ]), $profiles);
    }

    private function seedReviewUsers(int $roleId): array
    {
        $profiles = [
            ['Đặng Minh Anh', 'reviewer.minhanh@homer.vn', '0665497698', 'Nữ', '1996-02-14', '17 Nguyễn Du, Hai Bà Trưng, Hà Nội'],
            ['Nguyễn Hải Đăng', 'reviewer.haidang@homer.vn', '0213856066', 'Nam', '1994-07-22', '56 Trần Phú, Hải Châu, Đà Nẵng'],
            ['Trương Bảo Ngọc', 'reviewer.baongoc@homer.vn', '0150408296', 'Nữ', '1999-11-05', '31 Lê Thánh Tôn, Quận 1, TP. Hồ Chí Minh'],
            ['Phan Đức Long', 'reviewer.duclong@homer.vn', '0651469315', 'Nam', '1992-04-19', '84 Nguyễn Trãi, Ninh Kiều, Cần Thơ'],
            ['Mai Thanh Tâm', 'reviewer.thanhtam@homer.vn', '0278134388', 'Nữ', '1997-09-08', '22 Hoàng Văn Thụ, Nha Trang, Khánh Hòa'],
            ['Đinh Quốc Bảo', 'reviewer.quocbao@homer.vn', '0948489276', 'Nam', '1995-01-26', '49 Lạch Tray, Ngô Quyền, Hải Phòng'],
            ['Lâm Khánh Vy', 'reviewer.khanhvy@homer.vn', '0422661422', 'Nữ', '2000-06-17', '73 Phan Đình Phùng, Đà Lạt, Lâm Đồng'],
            ['Tạ Hoàng Phúc', 'reviewer.hoangphuc@homer.vn', '0193120284', 'Nam', '1993-12-11', '28 Võ Thị Sáu, Biên Hòa, Đồng Nai'],
            ['Hồ Ngọc Mai', 'reviewer.ngocmai@homer.vn', '0232735039', 'Nữ', '1998-03-30', '65 Hùng Vương, Huế, Thừa Thiên Huế'],
            ['Cao Tuấn Kiệt', 'reviewer.tuankiet@homer.vn', '0731295298', 'Nam', '1991-10-03', '40 Quang Trung, Hạ Long, Quảng Ninh'],
        ];

        return array_map(fn (array $profile) => User::query()->updateOrCreate(['email' => $profile[1]], [
            'vai_tro_id' => $roleId,
            'ho_ten' => $profile[0],
            'so_dien_thoai' => $profile[2],
            'gioi_tinh' => $profile[3],
            'ngay_sinh' => $profile[4],
            'quoc_tich' => 'Việt Nam',
            'dia_chi' => $profile[5],
            'bi_khoa' => false,
            'mat_khau' => self::PASSWORD,
        ]), $profiles);
    }

    private function seedHolidays(): void
    {
        $holidays = [
            ['Tết Dương lịch 2026', '2026-01-01', '2026-01-04', 'Kỳ nghỉ đầu năm và cao điểm du lịch Tết Dương lịch.'],
            ['Tết Nguyên đán Bính Ngọ', '2026-02-14', '2026-02-22', 'Kỳ nghỉ Tết Nguyên đán kéo dài 9 ngày, bao gồm ngày nghỉ cuối tuần.'],
            ['Giỗ Tổ Hùng Vương', '2026-04-26', '2026-04-27', 'Ngày Giỗ Tổ và ngày nghỉ bù liền kề.'],
            ['Ngày Chiến thắng và Quốc tế Lao động', '2026-04-30', '2026-05-03', 'Cao điểm lưu trú dịp lễ 30/4 và 1/5 kết hợp cuối tuần.'],
            ['Lễ Quốc khánh 2/9', '2026-08-29', '2026-09-02', 'Kỳ nghỉ Quốc khánh, bao gồm ngày nghỉ cuối tuần và ngày hoán đổi.'],
            ['Mùa lễ hội Giáng sinh', '2026-12-24', '2026-12-25', 'Giai đoạn nhu cầu lưu trú tăng cao trong mùa lễ hội cuối năm.'],
            ['Đêm giao thừa Dương lịch', '2026-12-31', '2026-12-31', 'Đêm giao thừa và chương trình đón năm mới 2027.'],
        ];

        foreach ($holidays as [$name, $start, $end, $note]) {
            Holiday::query()->updateOrCreate(['ten_ngay_le' => $name], [
                'ngay_bat_dau' => $start,
                'ngay_ket_thuc' => $end,
                'lap_lai_hang_nam' => false,
                'ghi_chu' => $note,
            ]);
        }
    }

    private function configureMonthlyPrices(): void
    {
        $adjustments = [
            1 => 8,
            2 => 18,
            3 => 3,
            4 => 10,
            5 => 8,
            6 => 15,
            7 => 18,
            8 => 12,
            9 => -5,
            10 => 0,
            11 => 5,
            12 => 20,
        ];

        foreach ($adjustments as $month => $percent) {
            MonthlyPriceAdjustment::query()->updateOrCreate(['thang' => $month], [
                'ty_le_dieu_chinh' => $percent,
            ]);
        }
    }

    private function normalizeExistingPeople(): void
    {
        $profiles = [
            'admin@homer.com' => ['Nguyễn Minh Đức', 'admin@homer.com', '0702703651', 'Nam', '1988-03-15', '12 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh'],
            'manager@homer.com' => ['Trần Thu Hà', 'manager@homer.com', '0331131391', 'Nữ', '1991-08-20', '28 Lê Lợi, Quận 1, TP. Hồ Chí Minh'],
            'user@homer.com' => ['Lê Hoàng Anh', 'user@homer.com', '0745396538', 'Nam', '1994-12-06', '76 Trần Hưng Đạo, Quận 5, TP. Hồ Chí Minh'],
            'test@homer.com' => ['Phạm Gia Bảo', 'khach.bao@homer.vn', '0120791818', 'Nam', '1997-05-11', '35 Phan Chu Trinh, Hải Châu, Đà Nẵng'],
            'legacy.profile005@example.com' => ['Đỗ Minh Khang', 'khach.khang@homer.vn', '0373275035', 'Nam', '1993-10-24', '19 Hùng Vương, Huế, Thừa Thiên Huế'],
            'legacy.profile006@example.com' => ['Nguyễn Thùy Dương', 'quanly.duong@homer.vn', '0815206481', 'Nữ', '1990-02-18', '51 Võ Văn Tần, Quận 3, TP. Hồ Chí Minh'],
            'legacy.profile007@example.com' => ['Bùi Quốc Huy', 'khach.huy@homer.vn', '0487779350', 'Nam', '1996-07-09', '88 Nguyễn Văn Linh, Hải Châu, Đà Nẵng'],
            'legacy.profile008@example.com' => ['Vũ Khánh Linh', 'khach.linh@homer.vn', '0713748826', 'Nữ', '1999-01-27', '102 Lạch Tray, Ngô Quyền, Hải Phòng'],
            'legacy.profile009@example.com' => ['Nguyễn Văn Nam', 'demo.user015@example.com', '0675144775', 'Nam', '1995-04-16', '44 Nguyễn Trãi, Thanh Xuân, Hà Nội'],
            'legacy.profile010@example.com' => ['Nguyễn Văn Nam', 'demo.user019@example.com', '0375337752', 'Nam', '2004-05-25', '21 Điện Biên Phủ, Bình Thạnh, TP. Hồ Chí Minh'],
            'legacy.profile011@example.com' => ['Hoàng Anh Tuấn', 'demo.user020@example.com', '0879332947', 'Nam', '2003-11-23', '67 Cách Mạng Tháng Tám, Ninh Kiều, Cần Thơ'],
            'legacy.profile012@example.com' => ['Nguyễn Thu Thảo', 'demo.user021@example.com', '0986998070', 'Nữ', '1998-10-25', '14 Quang Trung, Hà Đông, Hà Nội'],
            'legacy.profile013@example.com' => ['Võ Phúc Tường', 'demo.user022@example.com', '0217561995', 'Nam', '1998-05-10', '39 Nguyễn Tất Thành, Thanh Khê, Đà Nẵng'],
        ];

        foreach ($profiles as $oldEmail => [$name, $newEmail, $phone, $gender, $birthday, $address]) {
            $user = User::query()->whereIn('email', [$oldEmail, $newEmail])->first();
            if ($user) {
                $user->update([
                    'ho_ten' => $name,
                    'email' => $newEmail,
                    'so_dien_thoai' => $phone,
                    'gioi_tinh' => $gender,
                    'ngay_sinh' => $birthday,
                    'quoc_tich' => 'Việt Nam',
                    'dia_chi' => $address,
                ]);

                Booking::query()->where('nguoi_dung_id', $user->id)->update([
                    'ho_ten_khach' => $name,
                    'email_khach' => $newEmail,
                    'so_dien_thoai_khach' => $phone,
                    'quoc_tich' => 'Việt Nam',
                ]);
            }

            Booking::query()->whereIn('email_khach', [$oldEmail, $newEmail])->update([
                'ho_ten_khach' => $name,
                'email_khach' => $newEmail,
                'so_dien_thoai_khach' => $phone,
                'quoc_tich' => 'Việt Nam',
            ]);
        }

        Maintenance::query()->whereKey(1)->where('ly_do', '2122')->update([
            'ly_do' => 'Kiểm tra hệ thống điện, nước và vệ sinh phòng định kỳ.',
            'trang_thai' => 'da_hoan_thanh',
        ]);
    }

    private function seedMaintenance($units): void
    {
        $reasons = [
            'Vệ sinh sâu, khử khuẩn và kiểm tra toàn bộ trang thiết bị trong phòng.',
            'Bảo dưỡng hệ thống điều hòa, quạt thông gió và làm sạch bộ lọc.',
            'Kiểm tra hệ thống điện, nước nóng và thay thế vật tư tiêu hao.',
            'Bảo trì nội thất, khóa cửa và xử lý các hạng mục hao mòn định kỳ.',
            'Kiểm tra an toàn phòng cháy chữa cháy và thiết bị cảnh báo.',
        ];

        foreach ($units->values() as $index => $unit) {
            $start = CarbonImmutable::create(2026, 8, 10, 0, 0, 0, 'Asia/Ho_Chi_Minh')->addDays($index % 9);
            $duration = $index % 2 === 0 ? 1 : 2;
            $end = $start->addDays($duration);

            Maintenance::query()->updateOrCreate([
                'can_homestay_id' => $unit->id,
                'ngay_bat_dau' => $start->toDateString(),
                'ngay_ket_thuc' => $end->toDateString(),
            ], [
                'ly_do' => $reasons[$index % count($reasons)],
                'trang_thai' => 'dang_len_lich',
            ]);
        }
    }

    private function seedCoupons(): array
    {
        $definitions = [
            'DEMO10' => ['phan_tram', 10, 500000, 300000, 100],
            'GIAM200K' => ['tien_mat', 200000, 1000000, 200000, 80],
            'STAY3N15' => ['phan_tram', 15, 1800000, 500000, 60],
            'HE2026' => ['phan_tram', 12, 1200000, 400000, 120],
            'VILLA500' => ['tien_mat', 500000, 5000000, 500000, 40],
        ];

        $coupons = [];
        foreach ($definitions as $code => [$type, $value, $minimum, $maximum, $limit]) {
            $coupons[$code] = Coupon::query()->updateOrCreate(['ma' => $code], [
                'loai_giam_gia' => $type,
                'gia_tri_giam_gia' => $value,
                'gia_tri_don_toi_thieu' => $minimum,
                'muc_giam_toi_da' => $maximum,
                'ngay_bat_dau' => '2026-01-01',
                'ngay_ket_thuc' => '2026-12-31',
                'gioi_han_su_dung' => $limit,
                'trang_thai' => 'hoat_dong',
            ]);
        }

        return $coupons;
    }

    private function discountAmount(Coupon $coupon, int $subtotal): int
    {
        $discount = $coupon->loai_giam_gia === 'phan_tram'
            ? (int) round($subtotal * (float) $coupon->gia_tri_giam_gia / 100)
            : (int) $coupon->gia_tri_giam_gia;

        if ((int) $coupon->muc_giam_toi_da > 0) {
            $discount = min($discount, (int) $coupon->muc_giam_toi_da);
        }

        return min($subtotal, $discount);
    }

    private function seedReview(Booking $booking, User $user, HomestayUnit $unit, int $stars, string $comment, int $index): void
    {
        $reviewedAt = CarbonImmutable::parse($booking->ngay_tra, 'Asia/Ho_Chi_Minh')->addDays(1)->setTime(19, 20 + $index);
        $review = Review::query()->updateOrCreate(['don_dat_can_id' => $booking->id], [
            'nguoi_dung_id' => $user->id,
            'can_homestay_id' => $unit->id,
            'so_sao' => $stars,
            'noi_dung' => $comment,
            'bi_khoa' => false,
            'vi_pham' => false,
            'ngay_danh_gia' => $reviewedAt,
        ]);

        $review->units()->sync([$unit->id]);
        $review->images()->delete();
        $image = $unit->primaryImage?->duong_dan;
        if ($image && $index % 2 === 0) {
            ReviewImage::query()->create([
                'danh_gia_id' => $review->id,
                'duong_dan' => $image,
                'thu_tu' => 0,
            ]);
        }
    }

    private function seedUnitReviewHistory($units, array $reviewers, array $coupons, BookingPriceService $priceService): void
    {
        $couponList = array_values($coupons);
        $reviewTexts = [
            1 => 'Phòng chưa đáp ứng kỳ vọng trong lần lưu trú này. Khâu vệ sinh và thời gian hỗ trợ cần được cải thiện rõ rệt.',
            2 => 'Không gian có ưu điểm nhưng một số thiết bị hoạt động chưa ổn định. Mong homestay kiểm tra kỹ hơn trước khi giao phòng.',
            3 => 'Trải nghiệm ở mức ổn, phòng đúng mô tả và đáp ứng các nhu cầu cơ bản. Dịch vụ có thể cải thiện thêm về tốc độ phản hồi.',
            4 => 'Phòng sạch, bố trí hợp lý và nhân viên hỗ trợ nhiệt tình. Một vài chi tiết nhỏ chưa hoàn hảo nhưng tổng thể rất tốt.',
            5 => 'Trải nghiệm tuyệt vời, phòng đẹp, tiện nghi đầy đủ và dịch vụ chuyên nghiệp. Tôi chắc chắn sẽ lựa chọn lại khi có dịp.',
        ];

        foreach ($units->values() as $unitIndex => $unit) {
            foreach (range(1, 5) as $stars) {
                $sequence = $unitIndex * 5 + $stars;
                $code = sprintf('DEMO-RV-%02d-%d', $unit->id, $stars);
                [$checkIn, $checkOut] = $this->findReviewStayDates($unit, $code, $unitIndex, $stars);
                $user = $reviewers[($sequence - 1) % count($reviewers)];
                $coupon = $couponList[($sequence - 1) % count($couponList)];
                $price = $priceService->calculate($unit->loai_homestay_id, $checkIn, $checkOut);

                if (! $price) {
                    throw new \RuntimeException("Không tính được giá cho đơn đánh giá {$code}.");
                }

                $subtotal = (int) $price['subtotalBeforeVat'];
                $discount = $this->discountAmount($coupon, $subtotal);
                $taxable = max(0, $subtotal - $discount);
                $vat = (int) round($taxable * 0.08);
                $total = $taxable + $vat;
                $deposit = (int) round($total * 0.3);
                $bookedAt = CarbonImmutable::parse($checkIn, 'Asia/Ho_Chi_Minh')->subDays(20 + ($sequence % 18))->setTime(10 + ($sequence % 8), 10);
                $capacity = max(1, (int) $unit->type->suc_chua);
                $guests = min($capacity, 1 + ($sequence % $capacity));

                $booking = Booking::query()->updateOrCreate(['ma_don' => $code], [
                    'request_key' => 'report-review-'.strtolower($code),
                    'nguoi_dung_id' => $user->id,
                    'ma_giam_gia_id' => $coupon->id,
                    'ho_ten_khach' => $user->ho_ten,
                    'email_khach' => $user->email,
                    'so_dien_thoai_khach' => $user->so_dien_thoai,
                    'quoc_tich' => 'Việt Nam',
                    'ghi_chu' => 'Khách đề nghị chuẩn bị phòng sạch, kiểm tra thiết bị và hỗ trợ hướng dẫn nhận phòng trước khi đến.',
                    'ngay_nhan' => $checkIn,
                    'ngay_tra' => $checkOut,
                    'so_dem' => $price['nights'],
                    'so_khach' => $guests,
                    'tong_tien_goc' => (int) $price['baseTotal'],
                    'phu_thu_cuoi_tuan' => (int) $price['weekendSurchargeTotal'],
                    'phu_thu_ngay_le' => (int) $price['holidaySurchargeTotal'],
                    'tien_giam' => $discount,
                    'thue_vat' => $vat,
                    'tong_thanh_toan' => $total,
                    'phan_tram_coc' => 30,
                    'tien_da_coc' => $deposit,
                    'phuong_thuc_thanh_toan' => 'SePay - Chuyển khoản ngân hàng',
                    'trang_thai' => 'hoan_thanh',
                    'kieu_dat' => 'tu_dat',
                    'gio_nhan_tra' => 'Nhận phòng từ 14:00 - Trả phòng trước 12:00',
                    'duoc_hoan_coc' => false,
                    'so_tien_hoan_coc' => 0,
                    'danh_gia_vi_pham' => false,
                    'dat_tai_quay' => false,
                    'thoi_gian_dat' => $bookedAt,
                ]);

                $booking->details()->delete();
                $booking->details()->create([
                    'can_homestay_id' => $unit->id,
                    'so_dem' => $price['nights'],
                    'don_gia_binh_quan' => (int) round($price['baseTotal'] / $price['nights']),
                    'tong_tien_goc' => (int) $price['baseTotal'],
                    'phu_thu_cuoi_tuan' => (int) $price['weekendSurchargeTotal'],
                    'phu_thu_ngay_le' => (int) $price['holidaySurchargeTotal'],
                    'thanh_tien' => $subtotal,
                ]);

                SePayTransaction::query()->updateOrCreate(['ma_giao_dich' => "DEMO-RV-TXN-{$unit->id}-{$stars}"], [
                    'don_dat_can_id' => $booking->id,
                    'ma_don_sepay' => $code,
                    'loai_thong_bao' => 'payment.success',
                    'trang_thai' => 'da_thanh_toan',
                    'so_tien' => $deposit,
                    'tien_te' => 'VND',
                    'payload' => [
                        'demo' => true,
                        'order_invoice_number' => $code,
                        'transaction_date' => $bookedAt->addMinutes(3)->toIso8601String(),
                        'payment_method' => 'BANK_TRANSFER',
                    ],
                ]);

                $reviewedAt = CarbonImmutable::parse($checkOut, 'Asia/Ho_Chi_Minh')->addDays(1)->setTime(18, 10 + $stars * 5);
                $review = Review::query()->updateOrCreate(['don_dat_can_id' => $booking->id], [
                    'nguoi_dung_id' => $user->id,
                    'can_homestay_id' => $unit->id,
                    'so_sao' => $stars,
                    'noi_dung' => $reviewTexts[$stars].' Căn lưu trú: '.$unit->ten_can.'.',
                    'bi_khoa' => false,
                    'vi_pham' => false,
                    'ngay_danh_gia' => $reviewedAt,
                ]);

                $review->units()->sync([$unit->id]);
                $review->images()->delete();
                if ($stars >= 4 && $unit->primaryImage?->duong_dan) {
                    ReviewImage::query()->create([
                        'danh_gia_id' => $review->id,
                        'duong_dan' => $unit->primaryImage->duong_dan,
                        'thu_tu' => 0,
                    ]);
                }
            }
        }
    }

    private function rebalanceUnitReviewRatings($units): void
    {
        $reviewTexts = [
            1 => 'Trải nghiệm chưa đạt kỳ vọng; khâu vệ sinh và tốc độ hỗ trợ cần được cải thiện.',
            2 => 'Phòng có ưu điểm nhưng một số thiết bị và dịch vụ vẫn cần được kiểm tra kỹ hơn.',
            3 => 'Phòng đúng mô tả, đáp ứng các nhu cầu cơ bản và có chất lượng ở mức khá.',
            4 => 'Phòng sạch, bố trí hợp lý, tiện nghi tốt và nhân viên hỗ trợ nhiệt tình.',
            5 => 'Trải nghiệm rất tốt, phòng đẹp, đầy đủ tiện nghi và dịch vụ chuyên nghiệp.',
        ];
        $sixReviewPatterns = [
            [2, 3, 3, 4, 4, 5], // 3.5
            [4, 4, 4, 5, 5, 5], // 4.5
        ];
        $fiveReviewPatterns = [
            [1, 2, 3, 4, 5], // 3.0
            [3, 3, 4, 5, 5], // 4.0
            [4, 5, 5, 5, 5], // 4.8
            [5, 5, 5, 5, 5], // 5.0
        ];
        $sixIndex = 0;
        $fiveIndex = 0;

        foreach ($units->values() as $unit) {
            $reviews = $unit->reviews()
                ->where('bi_khoa', false)
                ->where('vi_pham', false)
                ->orderBy('danh_gia.id')
                ->get();

            if ($reviews->count() >= 6) {
                $pattern = $sixReviewPatterns[$sixIndex % count($sixReviewPatterns)];
                $sixIndex++;
            } else {
                $pattern = $fiveReviewPatterns[$fiveIndex % count($fiveReviewPatterns)];
                $fiveIndex++;
            }

            foreach ($reviews->values() as $index => $review) {
                $stars = $pattern[$index % count($pattern)];
                $review->update([
                    'so_sao' => $stars,
                    'noi_dung' => $reviewTexts[$stars].' Căn lưu trú: '.$unit->ten_can.'.',
                ]);
            }
        }
    }

    private function findReviewStayDates(HomestayUnit $unit, string $code, int $unitIndex, int $stars): array
    {
        $start = CarbonImmutable::create(2026, 1, 5, 0, 0, 0, 'Asia/Ho_Chi_Minh')
            ->addDays(($stars - 1) * 32 + ($unitIndex % 5) * 3);

        for ($attempt = 0; $attempt < 45; $attempt++) {
            $candidateStart = $start->addDays($attempt);
            $candidateEnd = $candidateStart->addDays(3);
            $overlap = Booking::query()
                ->where('ma_don', '!=', $code)
                ->whereIn('trang_thai', ['cho_thanh_toan', 'da_xac_nhan', 'hoan_thanh', 'Đã xác nhận', 'Hoàn thành'])
                ->whereDate('ngay_nhan', '<', $candidateEnd->toDateString())
                ->whereDate('ngay_tra', '>', $candidateStart->toDateString())
                ->whereHas('details', fn ($query) => $query->where('can_homestay_id', $unit->id))
                ->exists();

            if (! $overlap) {
                return [$candidateStart->toDateString(), $candidateEnd->toDateString()];
            }
        }

        throw new \RuntimeException("Không tìm được khoảng ngày trống để tạo đánh giá cho căn {$unit->ten_can}.");
    }

    private function noteFor(int $index): string
    {
        return [
            'Nhờ chuẩn bị phòng yên tĩnh, ưu tiên tầng cao nếu còn.',
            'Gia đình có trẻ nhỏ, vui lòng hỗ trợ thêm một bộ chăn gối.',
            'Dự kiến đến lúc 15:30, vui lòng hướng dẫn chỗ đỗ xe.',
            'Khách kỷ niệm ngày cưới, mong phòng được chuẩn bị gọn gàng.',
            'Nhóm bạn cần sử dụng bếp và khu sinh hoạt chung.',
        ][$index % 5];
    }
}
