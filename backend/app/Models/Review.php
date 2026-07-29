<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Review extends Model
{
    protected $table = 'danh_gia';

    protected $fillable = [
        'don_dat_can_id',
        'nguoi_dung_id',
        'can_homestay_id',
        'so_sao',
        'noi_dung',
        'bi_khoa',
        'vi_pham',
        'ngay_danh_gia',
    ];

    protected function casts(): array
    {
        return [
            'bi_khoa' => 'boolean',
            'vi_pham' => 'boolean',
            'ngay_danh_gia' => 'datetime',
        ];
    }

    public function booking()
    {
        return $this->belongsTo(Booking::class, 'don_dat_can_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'nguoi_dung_id');
    }

    public function unit()
    {
        return $this->belongsTo(HomestayUnit::class, 'can_homestay_id');
    }

    public function units()
    {
        return $this->belongsToMany(HomestayUnit::class, 'danh_gia_can_homestay', 'danh_gia_id', 'can_homestay_id')
            ->withTimestamps();
    }

    public function images()
    {
        return $this->hasMany(ReviewImage::class, 'danh_gia_id')->orderBy('thu_tu');
    }
}
