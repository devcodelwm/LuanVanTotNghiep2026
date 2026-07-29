<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Booking extends Model
{
    protected $table = 'don_dat_can';

    protected $fillable = [
        'ma_don',
        'request_key',
        'hold_token',
        'nguoi_dung_id',
        'ma_giam_gia_id',
        'ho_ten_khach',
        'email_khach',
        'so_dien_thoai_khach',
        'quoc_tich',
        'ghi_chu',
        'ngay_nhan',
        'ngay_tra',
        'so_dem',
        'so_khach',
        'tong_tien_goc',
        'phu_thu_cuoi_tuan',
        'phu_thu_ngay_le',
        'tien_giam',
        'thue_vat',
        'tong_thanh_toan',
        'phan_tram_coc',
        'tien_da_coc',
        'phuong_thuc_thanh_toan',
        'trang_thai',
        'kieu_dat',
        'gio_nhan_tra',
        'thong_tin_hoan_coc',
        'trang_thai_huy_muc_tieu',
        'duoc_hoan_coc',
        'so_tien_hoan_coc',
        'so_ngay_chinh_sach_huy',
        'danh_gia_vi_pham',
        'dat_tai_quay',
        'thoi_gian_dat',
    ];

    protected function casts(): array
    {
        return [
            'ngay_nhan' => 'date',
            'ngay_tra' => 'date',
            'thoi_gian_dat' => 'datetime',
            'dat_tai_quay' => 'boolean',
            'duoc_hoan_coc' => 'boolean',
            'danh_gia_vi_pham' => 'boolean',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'nguoi_dung_id');
    }

    public function coupon()
    {
        return $this->belongsTo(Coupon::class, 'ma_giam_gia_id');
    }

    public function details()
    {
        return $this->hasMany(BookingDetail::class, 'don_dat_can_id');
    }

    public function reviews()
    {
        return $this->hasMany(Review::class, 'don_dat_can_id');
    }
}
