<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BookingDetail extends Model
{
    protected $table = 'chi_tiet_don_dat_can';

    protected $fillable = [
        'don_dat_can_id',
        'can_homestay_id',
        'so_dem',
        'don_gia_binh_quan',
        'tong_tien_goc',
        'phu_thu_cuoi_tuan',
        'phu_thu_ngay_le',
        'thanh_tien',
    ];

    public function booking()
    {
        return $this->belongsTo(Booking::class, 'don_dat_can_id');
    }

    public function unit()
    {
        return $this->belongsTo(HomestayUnit::class, 'can_homestay_id');
    }
}
