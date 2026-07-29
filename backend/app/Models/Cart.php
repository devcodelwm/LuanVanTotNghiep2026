<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Cart extends Model
{
    protected $table = 'len_lich';

    protected $fillable = [
        'nguoi_dung_id',
        'trang_thai',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'nguoi_dung_id');
    }

    public function items()
    {
        return $this->hasMany(CartItem::class, 'len_lich_id');
    }
}
