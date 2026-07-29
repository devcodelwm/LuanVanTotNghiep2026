<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HomestayUnitImage extends Model
{
    protected $table = 'anh_can_homestay';

    protected $fillable = [
        'can_homestay_id',
        'duong_dan',
        'la_anh_chinh',
        'thu_tu',
    ];

    protected function casts(): array
    {
        return [
            'la_anh_chinh' => 'boolean',
            'thu_tu' => 'integer',
        ];
    }

    public function unit()
    {
        return $this->belongsTo(HomestayUnit::class, 'can_homestay_id');
    }
}
