<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Fresh installations already use ten_can in the original schema.
        if (! Schema::hasColumn('can_homestay', 'ma_can')) {
            return;
        }

        DB::table('can_homestay')->update([
            'ten_can' => DB::raw('ma_can'),
        ]);

        Schema::table('can_homestay', function (Blueprint $table): void {
            $table->dropUnique('can_homestay_ma_can_unique');
            $table->dropColumn('ma_can');
            $table->unique('ten_can', 'can_homestay_ten_can_unique');
        });
    }

    public function down(): void
    {
        Schema::table('can_homestay', function (Blueprint $table): void {
            $table->dropUnique('can_homestay_ten_can_unique');
            $table->string('ma_can', 50)->nullable()->after('loai_homestay_id');
        });

        DB::table('can_homestay')->update([
            'ma_can' => DB::raw('ten_can'),
        ]);

        Schema::table('can_homestay', function (Blueprint $table): void {
            $table->string('ma_can', 50)->nullable(false)->change();
            $table->unique('ma_can', 'can_homestay_ma_can_unique');
        });
    }
};
