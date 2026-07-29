<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HomestayType extends Model
{
    protected $table = 'loai_homestay';

    protected $fillable = [
        'ten_loai',
        'mo_ta',
        'suc_chua',
        'so_phong_ngu',
        'so_phong_tam',
        'dien_tich',
        'gia_goc',
        'icon',
        'gia_tri_phu_thu_cuoi_tuan',
        'gia_tri_phu_thu_ngay_le',
        'trang_thai',
    ];

    protected function casts(): array
    {
        return [
            'suc_chua' => 'integer',
            'so_phong_ngu' => 'integer',
            'so_phong_tam' => 'integer',
            'dien_tich' => 'decimal:2',
            'gia_goc' => 'integer',
            'gia_tri_phu_thu_cuoi_tuan' => 'decimal:2',
            'gia_tri_phu_thu_ngay_le' => 'decimal:2',
        ];
    }

    public function units()
    {
        return $this->hasMany(HomestayUnit::class, 'loai_homestay_id');
    }

    public function amenities()
    {
        return $this->belongsToMany(Amenity::class, 'loai_homestay_tien_ich', 'loai_homestay_id', 'tien_ich_id');
    }
}
