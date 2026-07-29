<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Amenity extends Model
{
    protected $table = 'tien_ich';

    protected $fillable = [
        'ma_tien_ich',
        'ten_tien_ich',
        'icon',
    ];

    public function homestayTypes()
    {
        return $this->belongsToMany(HomestayType::class, 'loai_homestay_tien_ich', 'tien_ich_id', 'loai_homestay_id');
    }
}
