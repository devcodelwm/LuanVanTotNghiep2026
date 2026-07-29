<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MonthlyPriceAdjustment extends Model
{
    protected $table = 'gia_theo_thang';

    protected $fillable = [
        'thang',
        'ty_le_dieu_chinh',
    ];

    protected function casts(): array
    {
        return [
            'thang' => 'integer',
            'ty_le_dieu_chinh' => 'decimal:2',
        ];
    }
}
