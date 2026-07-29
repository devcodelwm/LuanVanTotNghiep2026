<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('giao_dich_sepay', function (Blueprint $table) {
            $table->id();
            $table->foreignId('don_dat_can_id')->nullable()->constrained('don_dat_can')->nullOnDelete();
            $table->string('ma_giao_dich', 191)->unique();
            $table->string('ma_don_sepay', 191)->nullable();
            $table->string('loai_thong_bao', 50);
            $table->string('trang_thai', 50);
            $table->unsignedBigInteger('so_tien')->default(0);
            $table->string('tien_te', 10)->default('VND');
            $table->json('payload');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('giao_dich_sepay');
    }
};
