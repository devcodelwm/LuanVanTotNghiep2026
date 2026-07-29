<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ReviewImage extends Model
{
    protected $table = 'anh_danh_gia';

    protected $fillable = [
        'danh_gia_id',
        'duong_dan',
        'thu_tu',
    ];

    public function review()
    {
        return $this->belongsTo(Review::class, 'danh_gia_id');
    }
}
