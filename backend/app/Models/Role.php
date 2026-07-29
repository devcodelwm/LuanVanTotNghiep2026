<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Role extends Model
{
    protected $table = 'vai_tro';

    protected $fillable = [
        'ma_vai_tro',
        'ten_vai_tro',
    ];

    public function users()
    {
        return $this->hasMany(User::class, 'vai_tro_id');
    }
}
