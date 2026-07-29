<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const FOREIGN_KEY = 'giao_dich_sepay_don_dat_can_id_foreign';

    public function up(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            return;
        }

        DB::table('giao_dich_sepay')
            ->whereNotNull('don_dat_can_id')
            ->whereNotExists(function ($query): void {
                $query->selectRaw('1')
                    ->from('don_dat_can')
                    ->whereColumn('don_dat_can.id', 'giao_dich_sepay.don_dat_can_id');
            })
            ->update(['don_dat_can_id' => null]);

        DB::statement('ALTER TABLE `giao_dich_sepay` ENGINE = InnoDB');

        if (! $this->foreignKeyExists()) {
            Schema::table('giao_dich_sepay', function (Blueprint $table): void {
                $table->foreign('don_dat_can_id', self::FOREIGN_KEY)
                    ->references('id')
                    ->on('don_dat_can')
                    ->nullOnDelete();
            });
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'mysql' || ! $this->foreignKeyExists()) {
            return;
        }

        Schema::table('giao_dich_sepay', function (Blueprint $table): void {
            $table->dropForeign(self::FOREIGN_KEY);
        });
    }

    private function foreignKeyExists(): bool
    {
        return DB::table('information_schema.TABLE_CONSTRAINTS')
            ->where('CONSTRAINT_SCHEMA', DB::getDatabaseName())
            ->where('TABLE_NAME', 'giao_dich_sepay')
            ->where('CONSTRAINT_NAME', self::FOREIGN_KEY)
            ->where('CONSTRAINT_TYPE', 'FOREIGN KEY')
            ->exists();
    }
};
