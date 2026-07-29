<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('anh_can_homestay') && Schema::hasColumn('anh_can_homestay', 'mo_ta')) {
            Schema::table('anh_can_homestay', function (Blueprint $table): void {
                $table->dropColumn('mo_ta');
            });
        }
    }

    public function down(): void
    {
        // Image descriptions are intentionally not part of the app workflow.
    }
};
