<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $today = now('Asia/Ho_Chi_Minh')->toDateString();
        $activeStatuses = [
            'cho_thanh_toan', 'Chờ thanh toán', 'cho_xac_nhan', 'Chờ xác nhận', 'pending',
            'het_han_thanh_toan', 'Hết hạn thanh toán', 'payment_expired',
            'da_xac_nhan', 'Đã xác nhận', 'confirmed',
            'hoan_thanh', 'Hoàn thành', 'completed',
        ];

        DB::table('don_dat_can')
            ->whereIn('trang_thai', $activeStatuses)
            ->whereDate('ngay_tra', '<=', $today)
            ->update(['trang_thai' => 'hoan_thanh']);

        DB::table('don_dat_can')
            ->whereIn('trang_thai', [
                'cho_thanh_toan', 'Chờ thanh toán', 'cho_xac_nhan', 'Chờ xác nhận', 'pending',
                'het_han_thanh_toan', 'Hết hạn thanh toán', 'payment_expired',
            ])
            ->whereDate('ngay_tra', '>', $today)
            ->update(['trang_thai' => 'da_xac_nhan']);

        Schema::table('don_dat_can', function (Blueprint $table): void {
            $table->string('trang_thai', 50)->default('da_xac_nhan')->change();
        });
    }

    public function down(): void
    {
        Schema::table('don_dat_can', function (Blueprint $table): void {
            $table->string('trang_thai', 50)->default('cho_thanh_toan')->change();
        });
    }
};
