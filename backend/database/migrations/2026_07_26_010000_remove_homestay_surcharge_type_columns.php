<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('loai_homestay', 'kieu_phu_thu_cuoi_tuan')) {
            return;
        }

        // Preserve the monetary equivalent of legacy fixed surcharges as percentages.
        DB::statement("UPDATE loai_homestay SET gia_tri_phu_thu_cuoi_tuan = CASE WHEN kieu_phu_thu_cuoi_tuan = 'tien_mat' AND gia_goc > 0 THEN ROUND(gia_tri_phu_thu_cuoi_tuan * 100 / gia_goc, 2) ELSE gia_tri_phu_thu_cuoi_tuan END, gia_tri_phu_thu_ngay_le = CASE WHEN kieu_phu_thu_ngay_le = 'tien_mat' AND gia_goc > 0 THEN ROUND(gia_tri_phu_thu_ngay_le * 100 / gia_goc, 2) ELSE gia_tri_phu_thu_ngay_le END");

        DB::statement('ALTER TABLE loai_homestay DROP CONSTRAINT chk_loai_phu_thu_cuoi_tuan');
        DB::statement('ALTER TABLE loai_homestay DROP CONSTRAINT chk_loai_phu_thu_ngay_le');

        Schema::table('loai_homestay', function (Blueprint $table): void {
            $table->dropColumn(['kieu_phu_thu_cuoi_tuan', 'kieu_phu_thu_ngay_le']);
        });

        DB::statement('ALTER TABLE loai_homestay ADD CONSTRAINT chk_loai_phu_thu_cuoi_tuan CHECK (gia_tri_phu_thu_cuoi_tuan <= 100)');
        DB::statement('ALTER TABLE loai_homestay ADD CONSTRAINT chk_loai_phu_thu_ngay_le CHECK (gia_tri_phu_thu_ngay_le <= 100)');
    }

    public function down(): void
    {
        if (Schema::hasColumn('loai_homestay', 'kieu_phu_thu_cuoi_tuan')) {
            return;
        }

        DB::statement('ALTER TABLE loai_homestay DROP CONSTRAINT chk_loai_phu_thu_cuoi_tuan');
        DB::statement('ALTER TABLE loai_homestay DROP CONSTRAINT chk_loai_phu_thu_ngay_le');

        Schema::table('loai_homestay', function (Blueprint $table): void {
            $table->string('kieu_phu_thu_cuoi_tuan', 20)->default('phan_tram')->after('icon');
            $table->string('kieu_phu_thu_ngay_le', 20)->default('phan_tram')->after('gia_tri_phu_thu_cuoi_tuan');
        });

        DB::statement("ALTER TABLE loai_homestay ADD CONSTRAINT chk_loai_phu_thu_cuoi_tuan CHECK (kieu_phu_thu_cuoi_tuan <> 'phan_tram' OR gia_tri_phu_thu_cuoi_tuan <= 100)");
        DB::statement("ALTER TABLE loai_homestay ADD CONSTRAINT chk_loai_phu_thu_ngay_le CHECK (kieu_phu_thu_ngay_le <> 'phan_tram' OR gia_tri_phu_thu_ngay_le <= 100)");
    }
};
