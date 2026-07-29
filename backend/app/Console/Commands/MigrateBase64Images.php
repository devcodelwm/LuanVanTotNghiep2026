<?php

namespace App\Console\Commands;

use App\Services\ImageStorageService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class MigrateBase64Images extends Command
{
    protected $signature = 'images:migrate-to-storage {--dry-run : Chi dem anh Base64, khong thay doi du lieu}';

    protected $description = 'Chuyen anh Base64 trong database thanh file tren public disk va luu path tuong doi';

    public function handle(ImageStorageService $images): int
    {
        $targets = [
            ['table' => 'anh_can_homestay', 'column' => 'duong_dan', 'directory' => 'homestays'],
            ['table' => 'anh_danh_gia', 'column' => 'duong_dan', 'directory' => 'reviews'],
            ['table' => 'nguoi_dung', 'column' => 'anh_dai_dien', 'directory' => 'avatars'],
        ];

        $dryRun = (bool) $this->option('dry-run');
        $total = 0;
        $converted = 0;

        foreach ($targets as $target) {
            if (! Schema::hasTable($target['table']) || ! Schema::hasColumn($target['table'], $target['column'])) {
                continue;
            }

            $query = DB::table($target['table'])
                ->where($target['column'], 'like', 'data:image/%')
                ->orderBy('id');
            $count = (clone $query)->count();
            $total += $count;
            $this->line("{$target['table']}.{$target['column']}: {$count} anh Base64");

            if ($dryRun || $count === 0) {
                continue;
            }

            $query->chunkById(25, function ($rows) use ($images, $target, &$converted): void {
                foreach ($rows as $row) {
                    $path = $images->storeDataUrl((string) $row->{$target['column']}, $target['directory']);
                    if ($path === null) {
                        $this->warn("Bo qua {$target['table']}#{$row->id}: Base64 khong hop le.");

                        continue;
                    }

                    DB::table($target['table'])
                        ->where('id', $row->id)
                        ->update([$target['column'] => $path]);
                    $converted++;
                }
            });
        }

        $this->info($dryRun
            ? "Dry run: tim thay {$total} anh Base64."
            : "Da chuyen {$converted}/{$total} anh Base64 sang file/path.");

        return self::SUCCESS;
    }
}
