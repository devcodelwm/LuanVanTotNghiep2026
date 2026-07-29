<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('don_dat_can')
            ->whereIn('trang_thai', ['cho_xac_nhan', 'pending', 'Chờ xác nhận'])
            ->update(['trang_thai' => 'da_xac_nhan']);

        Schema::table('don_dat_can', function (Blueprint $table): void {
            $table->string('trang_thai', 50)->default('cho_thanh_toan')->change();
        });
    }

    public function down(): void
    {
        DB::table('don_dat_can')
            ->where('trang_thai', 'cho_thanh_toan')
            ->update(['trang_thai' => 'cho_xac_nhan']);

        Schema::table('don_dat_can', function (Blueprint $table): void {
            $table->string('trang_thai', 50)->default('cho_xac_nhan')->change();
        });
    }
};
