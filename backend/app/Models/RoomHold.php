<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RoomHold extends Model
{
    protected $table = 'giu_can_tam';

    protected $fillable = [
        'hold_token',
        'can_homestay_id',
        'ngay_nhan',
        'ngay_tra',
        'het_han_luc',
    ];

    protected function casts(): array
    {
        return [
            'ngay_nhan' => 'date',
            'ngay_tra' => 'date',
            'het_han_luc' => 'datetime',
        ];
    }
}
