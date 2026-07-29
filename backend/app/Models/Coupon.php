<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Coupon extends Model
{
    protected $table = 'ma_giam_gia';

    protected $fillable = [
        'ma',
        'loai_giam_gia',
        'gia_tri_giam_gia',
        'gia_tri_don_toi_thieu',
        'muc_giam_toi_da',
        'ngay_bat_dau',
        'ngay_ket_thuc',
        'gioi_han_su_dung',
        'trang_thai',
    ];

    protected function casts(): array
    {
        return [
            'gia_tri_giam_gia' => 'decimal:2',
            'gia_tri_don_toi_thieu' => 'integer',
            'muc_giam_toi_da' => 'integer',
            'ngay_bat_dau' => 'date',
            'ngay_ket_thuc' => 'date',
            'gioi_han_su_dung' => 'integer',
        ];
    }
}
