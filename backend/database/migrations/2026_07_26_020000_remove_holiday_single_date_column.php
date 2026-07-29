<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('ngay_le', 'ngay')) {
            return;
        }

        DB::statement('UPDATE ngay_le SET ngay_bat_dau = COALESCE(ngay_bat_dau, ngay), ngay_ket_thuc = COALESCE(ngay_ket_thuc, ngay_bat_dau, ngay)');
        DB::statement('ALTER TABLE ngay_le DROP CONSTRAINT chk_ngay_le_du_lieu');
        DB::statement('ALTER TABLE ngay_le DROP CONSTRAINT chk_ngay_le_khoang_ngay');

        Schema::table('ngay_le', function (Blueprint $table): void {
            $table->dropColumn('ngay');
        });

        DB::statement('ALTER TABLE ngay_le ADD CONSTRAINT chk_ngay_le_du_lieu CHECK (ngay_bat_dau IS NOT NULL AND ngay_ket_thuc IS NOT NULL)');
        DB::statement('ALTER TABLE ngay_le ADD CONSTRAINT chk_ngay_le_khoang_ngay CHECK (ngay_ket_thuc >= ngay_bat_dau)');
    }

    public function down(): void
    {
        if (Schema::hasColumn('ngay_le', 'ngay')) {
            return;
        }

        DB::statement('ALTER TABLE ngay_le DROP CONSTRAINT chk_ngay_le_du_lieu');
        DB::statement('ALTER TABLE ngay_le DROP CONSTRAINT chk_ngay_le_khoang_ngay');

        Schema::table('ngay_le', function (Blueprint $table): void {
            $table->date('ngay')->nullable()->after('ten_ngay_le');
        });

        DB::statement('UPDATE ngay_le SET ngay = ngay_bat_dau WHERE ngay_bat_dau = ngay_ket_thuc');
        DB::statement('ALTER TABLE ngay_le ADD CONSTRAINT chk_ngay_le_du_lieu CHECK (ngay IS NOT NULL OR (ngay_bat_dau IS NOT NULL AND ngay_ket_thuc IS NOT NULL))');
        DB::statement('ALTER TABLE ngay_le ADD CONSTRAINT chk_ngay_le_khoang_ngay CHECK (ngay_ket_thuc IS NULL OR ngay_bat_dau IS NULL OR ngay_ket_thuc >= ngay_bat_dau)');
    }
};
