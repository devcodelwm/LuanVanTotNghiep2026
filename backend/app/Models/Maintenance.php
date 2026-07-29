<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;

class Maintenance extends Model
{
    protected $table = 'bao_tri_can';

    protected $fillable = [
        'can_homestay_id',
        'ngay_bat_dau',
        'ngay_ket_thuc',
        'ly_do',
        'trang_thai',
    ];

    protected function casts(): array
    {
        return [
            'ngay_bat_dau' => 'date',
            'ngay_ket_thuc' => 'date',
        ];
    }

    public static function syncStatuses(): void
    {
        $today = Carbon::today()->toDateString();

        static::query()
            ->whereDate('ngay_ket_thuc', '<', $today)
            ->where('trang_thai', '!=', 'hoan_thanh')
            ->update(['trang_thai' => 'hoan_thanh']);

        static::query()
            ->whereDate('ngay_bat_dau', '<=', $today)
            ->whereDate('ngay_ket_thuc', '>=', $today)
            ->where('trang_thai', '!=', 'dang_bao_tri')
            ->update(['trang_thai' => 'dang_bao_tri']);

        static::query()
            ->whereDate('ngay_bat_dau', '>', $today)
            ->where('trang_thai', '!=', 'dang_len_lich')
            ->update(['trang_thai' => 'dang_len_lich']);
    }

    public function unit()
    {
        return $this->belongsTo(HomestayUnit::class, 'can_homestay_id');
    }
}
