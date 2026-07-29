<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Holiday extends Model
{
    protected $table = 'ngay_le';

    protected $fillable = [
        'ten_ngay_le',
        'ngay_bat_dau',
        'ngay_ket_thuc',
        'lap_lai_hang_nam',
        'ghi_chu',
    ];

    protected function casts(): array
    {
        return [
            'ngay_bat_dau' => 'date',
            'ngay_ket_thuc' => 'date',
            'lap_lai_hang_nam' => 'boolean',
        ];
    }
}
