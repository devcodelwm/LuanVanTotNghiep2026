<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('loai_homestay', 'so_tang')) {
            return;
        }

        DB::statement('ALTER TABLE loai_homestay DROP CONSTRAINT chk_loai_so_tang');

        Schema::table('loai_homestay', function (Blueprint $table): void {
            $table->dropColumn('so_tang');
        });
    }

    public function down(): void
    {
        if (Schema::hasColumn('loai_homestay', 'so_tang')) {
            return;
        }

        Schema::table('loai_homestay', function (Blueprint $table): void {
            $table->unsignedSmallInteger('so_tang')->default(1)->after('so_phong_tam');
        });

        DB::statement('ALTER TABLE loai_homestay ADD CONSTRAINT chk_loai_so_tang CHECK (so_tang > 0)');
    }
};
