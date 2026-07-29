<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HomestayUnit extends Model
{
    protected $table = 'can_homestay';

    protected $fillable = [
        'loai_homestay_id',
        'ten_can',
        'trang_thai',
    ];

    public function type()
    {
        return $this->belongsTo(HomestayType::class, 'loai_homestay_id');
    }

    public function images()
    {
        return $this->hasMany(HomestayUnitImage::class, 'can_homestay_id')->orderByDesc('la_anh_chinh')->orderBy('thu_tu');
    }

    public function primaryImage()
    {
        return $this->hasOne(HomestayUnitImage::class, 'can_homestay_id')->where('la_anh_chinh', true)->oldest('thu_tu');
    }

    public function maintenances()
    {
        return $this->hasMany(Maintenance::class, 'can_homestay_id');
    }

    public function reviews()
    {
        return $this->belongsToMany(Review::class, 'danh_gia_can_homestay', 'can_homestay_id', 'danh_gia_id')
            ->withTimestamps();
    }
}
