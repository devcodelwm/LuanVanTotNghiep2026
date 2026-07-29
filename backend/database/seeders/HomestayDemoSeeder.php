<?php

namespace Database\Seeders;

use App\Models\Amenity;
use App\Models\Coupon;
use App\Models\Holiday;
use App\Models\HomestayType;
use App\Models\HomestayUnit;
use App\Models\MonthlyPriceAdjustment;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class HomestayDemoSeeder extends Seeder
{
    public function run(): void
    {
        $roles = collect([
            ['ma_vai_tro' => 'admin', 'ten_vai_tro' => 'Quản trị viên'],
            ['ma_vai_tro' => 'quanly', 'ten_vai_tro' => 'Quản lý homestay'],
            ['ma_vai_tro' => 'khach', 'ten_vai_tro' => 'Khách hàng'],
        ])->mapWithKeys(fn (array $role) => [
            $role['ma_vai_tro'] => Role::query()->updateOrCreate(
                ['ma_vai_tro' => $role['ma_vai_tro']],
                ['ten_vai_tro' => $role['ten_vai_tro']]
            ),
        ]);

        User::query()->updateOrCreate(
            ['email' => 'admin@homer.com'],
            [
                'vai_tro_id' => $roles['admin']->id,
                'ho_ten' => 'Nguyễn Admin',
                'mat_khau' => Hash::make('123456'),
            ]
        );

        User::query()->updateOrCreate(
            ['email' => 'manager@homer.com'],
            [
                'vai_tro_id' => $roles['quanly']->id,
                'ho_ten' => 'Nguyễn Quản Lý',
                'mat_khau' => Hash::make('123456'),
            ]
        );

        User::query()->updateOrCreate(
            ['email' => 'user@homer.com'],
            [
                'vai_tro_id' => $roles['khach']->id,
                'ho_ten' => 'Khách Homer',
                'mat_khau' => Hash::make('123456'),
                'so_dien_thoai' => '0900000000',
            ]
        );

        $amenities = collect([
            ['ma_tien_ich' => 'wifi', 'ten_tien_ich' => 'Wifi miễn phí', 'icon' => 'wifi'],
            ['ma_tien_ich' => 'pool', 'ten_tien_ich' => 'Hồ bơi', 'icon' => 'pool'],
            ['ma_tien_ich' => 'parking', 'ten_tien_ich' => 'Bãi đỗ xe', 'icon' => 'local_parking'],
            ['ma_tien_ich' => 'kitchen', 'ten_tien_ich' => 'Bếp nấu ăn', 'icon' => 'kitchen'],
            ['ma_tien_ich' => 'ac', 'ten_tien_ich' => 'Điều hòa', 'icon' => 'ac_unit'],
            ['ma_tien_ich' => 'washer', 'ten_tien_ich' => 'Máy giặt', 'icon' => 'local_laundry_service'],
        ])->mapWithKeys(fn (array $amenity) => [
            $amenity['ma_tien_ich'] => Amenity::query()->updateOrCreate(
                ['ma_tien_ich' => $amenity['ma_tien_ich']],
                $amenity
            ),
        ]);

        $villa = HomestayType::query()->updateOrCreate(
            ['id' => 1],
            [
                'ten_loai' => 'Villa 6 người',
                'mo_ta' => 'Loại homestay villa dành cho nhóm đông người hoặc gia đình.',
                'suc_chua' => 6,
                'so_phong_ngu' => 3,
                'so_phong_tam' => 2,
                'dien_tich' => 120,
                'gia_goc' => 2500000,
                'icon' => 'villa',
                'gia_tri_phu_thu_cuoi_tuan' => 20,
                'gia_tri_phu_thu_ngay_le' => 40,
                'trang_thai' => 'hoat_dong',
            ]
        );

        $double = HomestayType::query()->updateOrCreate(
            ['id' => 2],
            [
                'ten_loai' => 'Phòng đôi 2 người',
                'mo_ta' => 'Loại homestay phòng đôi phù hợp cho cặp đôi hoặc khách lẻ.',
                'suc_chua' => 2,
                'so_phong_ngu' => 1,
                'so_phong_tam' => 1,
                'dien_tich' => 35,
                'gia_goc' => 800000,
                'icon' => 'bed',
                'gia_tri_phu_thu_cuoi_tuan' => 5,
                'gia_tri_phu_thu_ngay_le' => 30,
                'trang_thai' => 'hoat_dong',
            ]
        );

        $villa->amenities()->sync([
            $amenities['wifi']->id,
            $amenities['ac']->id,
            $amenities['kitchen']->id,
            $amenities['parking']->id,
        ]);
        $double->amenities()->sync([
            $amenities['wifi']->id,
            $amenities['ac']->id,
        ]);

        $villaImages = [
            'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80',
            'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80',
        ];
        $doubleImages = [
            'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
            'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=800&q=80',
        ];

        $this->seedUnits([
            ['id' => 1, 'loai_homestay_id' => $villa->id, 'ten_can' => 'VILLA-A1'],
            ['id' => 2, 'loai_homestay_id' => $villa->id, 'ten_can' => 'VILLA-A2'],
            ['id' => 3, 'loai_homestay_id' => $villa->id, 'ten_can' => 'VILLA-A3'],
            ['id' => 4, 'loai_homestay_id' => $double->id, 'ten_can' => 'PHONG-B1'],
            ['id' => 5, 'loai_homestay_id' => $double->id, 'ten_can' => 'PHONG-B2'],
            ['id' => 6, 'loai_homestay_id' => $double->id, 'ten_can' => 'PHONG-B3'],
            ['id' => 7, 'loai_homestay_id' => $double->id, 'ten_can' => 'PHONG-B4'],
            ['id' => 8, 'loai_homestay_id' => $double->id, 'ten_can' => 'PHONG-B5'],
        ], [
            $villa->id => $villaImages,
            $double->id => $doubleImages,
        ]);

        for ($month = 1; $month <= 12; $month++) {
            MonthlyPriceAdjustment::query()->updateOrCreate(
                ['thang' => $month],
                ['ty_le_dieu_chinh' => 0]
            );
        }

        collect([
            ['ten_ngay_le' => 'Tết Dương lịch', 'ngay_bat_dau' => '2026-01-01', 'ngay_ket_thuc' => '2026-01-01', 'lap_lai_hang_nam' => true, 'ghi_chu' => 'Nghỉ Tết Dương lịch'],
            ['ten_ngay_le' => 'Giỗ Tổ Hùng Vương', 'ngay_bat_dau' => '2026-04-25', 'ngay_ket_thuc' => '2026-04-25', 'lap_lai_hang_nam' => false, 'ghi_chu' => 'Nghỉ Giỗ Tổ Hùng Vương'],
            ['ten_ngay_le' => 'Ngày Giải phóng miền Nam', 'ngay_bat_dau' => '2026-04-30', 'ngay_ket_thuc' => '2026-04-30', 'lap_lai_hang_nam' => true, 'ghi_chu' => 'Kỷ niệm Giải phóng miền Nam'],
            ['ten_ngay_le' => 'Quốc tế Lao động', 'ngay_bat_dau' => '2026-05-01', 'ngay_ket_thuc' => '2026-05-01', 'lap_lai_hang_nam' => true, 'ghi_chu' => 'Ngày Quốc tế Lao động'],
            ['ten_ngay_le' => 'Quốc khánh', 'ngay_bat_dau' => '2026-09-02', 'ngay_ket_thuc' => '2026-09-02', 'lap_lai_hang_nam' => true, 'ghi_chu' => 'Ngày Quốc khánh Việt Nam'],
        ])->each(fn (array $holiday) => Holiday::query()->updateOrCreate(
            ['ten_ngay_le' => $holiday['ten_ngay_le']],
            $holiday
        ));

        Coupon::query()->updateOrCreate(
            ['ma' => 'HOMER20'],
            [
                'loai_giam_gia' => 'phan_tram',
                'gia_tri_giam_gia' => 20,
                'gia_tri_don_toi_thieu' => 1000000,
                'muc_giam_toi_da' => 500000,
                'ngay_bat_dau' => '2026-01-01',
                'ngay_ket_thuc' => '2026-12-31',
                'gioi_han_su_dung' => 100,
                'trang_thai' => 'hoat_dong',
            ]
        );
    }

    private function seedUnits(array $units, array $imagesByType): void
    {
        foreach ($units as $unitData) {
            $unit = HomestayUnit::query()->updateOrCreate(
                ['id' => $unitData['id']],
                [
                    'loai_homestay_id' => $unitData['loai_homestay_id'],
                    'ten_can' => $unitData['ten_can'],
                    'trang_thai' => 'hoat_dong',
                ]
            );

            $unit->images()->delete();

            foreach ($imagesByType[$unitData['loai_homestay_id']] as $index => $image) {
                $unit->images()->create([
                    'duong_dan' => $image,
                    'la_anh_chinh' => $index === 0,
                    'thu_tu' => $index + 1,
                ]);
            }
        }
    }
}
