<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('loai_homestay_danh_muc');
        Schema::dropIfExists('danh_muc_homestay');
    }

    public function down(): void
    {
        // Danh muc homestay was removed because the app filters by loai_homestay directly.
    }
};
