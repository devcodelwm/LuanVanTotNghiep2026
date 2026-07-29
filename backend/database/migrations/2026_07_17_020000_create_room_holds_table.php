<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('giu_can_tam', function (Blueprint $table): void {
            $table->engine = 'InnoDB';
            $table->id();
            $table->uuid('hold_token');
            $table->foreignId('can_homestay_id')->constrained('can_homestay')->cascadeOnDelete();
            $table->date('ngay_nhan');
            $table->date('ngay_tra');
            $table->timestamp('het_han_luc');
            $table->timestamps();
            $table->unique(['hold_token', 'can_homestay_id'], 'uq_giu_can_token_can');
            $table->index(['can_homestay_id', 'ngay_nhan', 'ngay_tra', 'het_han_luc'], 'idx_giu_can_kha_dung');
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE giu_can_tam ADD CONSTRAINT chk_giu_can_khoang_ngay CHECK (ngay_tra > ngay_nhan)');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('giu_can_tam');
    }
};
