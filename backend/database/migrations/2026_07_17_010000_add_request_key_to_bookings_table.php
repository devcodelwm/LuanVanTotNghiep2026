<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('don_dat_can', function (Blueprint $table): void {
            $table->uuid('request_key')->nullable()->unique()->after('ma_don');
        });
    }

    public function down(): void
    {
        Schema::table('don_dat_can', function (Blueprint $table): void {
            $table->dropUnique(['request_key']);
            $table->dropColumn('request_key');
        });
    }
};
