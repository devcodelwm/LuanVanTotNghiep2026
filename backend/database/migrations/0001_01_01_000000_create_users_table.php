<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE migrations ENGINE=InnoDB');
        }

        Schema::create('vai_tro', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();
            $table->string('ma_vai_tro', 30)->unique();
            $table->string('ten_vai_tro');
            $table->timestamps();
        });

        Schema::create('nguoi_dung', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();
            $table->foreignId('vai_tro_id')->constrained('vai_tro')->cascadeOnUpdate()->restrictOnDelete();
            $table->string('ho_ten');
            $table->string('email', 191)->unique();
            $table->string('so_dien_thoai', 20)->nullable();
            $table->string('gioi_tinh', 20)->nullable();
            $table->date('ngay_sinh')->nullable();
            $table->string('quoc_tich', 80)->nullable();
            $table->text('dia_chi')->nullable();
            $table->longText('anh_dai_dien')->nullable();
            $table->boolean('bi_khoa')->default(false);
            $table->string('mat_khau');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('nguoi_dung');
        Schema::dropIfExists('vai_tro');
    }
};
