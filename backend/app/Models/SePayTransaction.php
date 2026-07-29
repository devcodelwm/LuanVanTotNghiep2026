<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SePayTransaction extends Model
{
    protected $table = 'giao_dich_sepay';

    protected $fillable = [
        'don_dat_can_id',
        'ma_giao_dich',
        'ma_don_sepay',
        'loai_thong_bao',
        'trang_thai',
        'so_tien',
        'tien_te',
        'payload',
    ];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
        ];
    }

    public function booking()
    {
        return $this->belongsTo(Booking::class, 'don_dat_can_id');
    }
}
