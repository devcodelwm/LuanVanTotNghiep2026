<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('loai_homestay', function (Blueprint $table) {
            $table->decimal('dien_tich', 10, 2)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('loai_homestay', function (Blueprint $table) {
            $table->unsignedInteger('dien_tich')->nullable()->change();
        });
    }
};
