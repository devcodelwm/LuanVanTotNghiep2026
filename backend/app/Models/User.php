<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    protected $table = 'nguoi_dung';

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'vai_tro_id',
        'ho_ten',
        'email',
        'so_dien_thoai',
        'gioi_tinh',
        'ngay_sinh',
        'quoc_tich',
        'dia_chi',
        'anh_dai_dien',
        'bi_khoa',
        'mat_khau',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'mat_khau',
    ];

    public function getAuthPassword(): string
    {
        return $this->mat_khau;
    }

    public function role()
    {
        return $this->belongsTo(Role::class, 'vai_tro_id');
    }

    public function bookings()
    {
        return $this->hasMany(Booking::class, 'nguoi_dung_id');
    }

    public function favorites()
    {
        return $this->belongsToMany(HomestayUnit::class, 'yeu_thich_can', 'nguoi_dung_id', 'can_homestay_id')
            ->withTimestamps();
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'ngay_sinh' => 'date',
            'bi_khoa' => 'boolean',
            'mat_khau' => 'hashed',
        ];
    }
}
