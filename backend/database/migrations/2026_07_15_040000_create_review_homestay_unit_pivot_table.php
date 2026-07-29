<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('danh_gia_can_homestay')) {
            Schema::create('danh_gia_can_homestay', function (Blueprint $table): void {
                $table->engine = 'InnoDB';
                $table->foreignId('danh_gia_id')->constrained('danh_gia')->cascadeOnDelete();
                $table->foreignId('can_homestay_id')->constrained('can_homestay')->cascadeOnDelete();
                $table->timestamps();
                $table->primary(['danh_gia_id', 'can_homestay_id'], 'pk_danh_gia_can');
            });
        }

        DB::table('danh_gia')
            ->join('chi_tiet_don_dat_can', 'chi_tiet_don_dat_can.don_dat_can_id', '=', 'danh_gia.don_dat_can_id')
            ->whereNotNull('danh_gia.don_dat_can_id')
            ->select('danh_gia.id as danh_gia_id', 'chi_tiet_don_dat_can.can_homestay_id')
            ->get()
            ->each(fn ($row) => DB::table('danh_gia_can_homestay')->insertOrIgnore([
                'danh_gia_id' => $row->danh_gia_id,
                'can_homestay_id' => $row->can_homestay_id,
                'created_at' => now(),
                'updated_at' => now(),
            ]));

        DB::table('danh_gia')
            ->whereNotNull('can_homestay_id')
            ->select('id', 'can_homestay_id')
            ->get()
            ->each(fn ($row) => DB::table('danh_gia_can_homestay')->insertOrIgnore([
                'danh_gia_id' => $row->id,
                'can_homestay_id' => $row->can_homestay_id,
                'created_at' => now(),
                'updated_at' => now(),
            ]));
    }

    public function down(): void
    {
        Schema::dropIfExists('danh_gia_can_homestay');
    }
};
