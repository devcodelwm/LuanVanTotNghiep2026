<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CartItem extends Model
{
    protected $table = 'chi_tiet_len_lich';

    protected $fillable = [
        'len_lich_id',
        'can_homestay_id',
        'ngay_nhan',
        'ngay_tra',
    ];

    protected function casts(): array
    {
        return [
            'ngay_nhan' => 'date',
            'ngay_tra' => 'date',
        ];
    }

    public function cart()
    {
        return $this->belongsTo(Cart::class, 'len_lich_id');
    }

    public function unit()
    {
        return $this->belongsTo(HomestayUnit::class, 'can_homestay_id');
    }
}
