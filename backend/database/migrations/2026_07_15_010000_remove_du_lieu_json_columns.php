<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('don_dat_can')) {
            Schema::table('don_dat_can', function (Blueprint $table): void {
                if (! Schema::hasColumn('don_dat_can', 'kieu_dat')) {
                    $table->string('kieu_dat', 20)->nullable()->after('trang_thai');
                }
                if (! Schema::hasColumn('don_dat_can', 'gio_nhan_tra')) {
                    $table->string('gio_nhan_tra', 120)->nullable()->after('kieu_dat');
                }
                if (! Schema::hasColumn('don_dat_can', 'thong_tin_hoan_coc')) {
                    $table->text('thong_tin_hoan_coc')->nullable()->after('gio_nhan_tra');
                }
                if (! Schema::hasColumn('don_dat_can', 'trang_thai_huy_muc_tieu')) {
                    $table->string('trang_thai_huy_muc_tieu', 50)->nullable()->after('thong_tin_hoan_coc');
                }
                if (! Schema::hasColumn('don_dat_can', 'duoc_hoan_coc')) {
                    $table->boolean('duoc_hoan_coc')->default(false)->after('trang_thai_huy_muc_tieu');
                }
                if (! Schema::hasColumn('don_dat_can', 'so_tien_hoan_coc')) {
                    $table->unsignedBigInteger('so_tien_hoan_coc')->default(0)->after('duoc_hoan_coc');
                }
                if (! Schema::hasColumn('don_dat_can', 'so_ngay_chinh_sach_huy')) {
                    $table->unsignedSmallInteger('so_ngay_chinh_sach_huy')->nullable()->after('so_tien_hoan_coc');
                }
                if (! Schema::hasColumn('don_dat_can', 'danh_gia_vi_pham')) {
                    $table->boolean('danh_gia_vi_pham')->default(false)->after('so_ngay_chinh_sach_huy');
                }
            });
        }

        $this->migrateUserJson();
        $this->migrateBookingJson();

        $this->dropJsonColumn('nguoi_dung');
        $this->dropJsonColumn('chi_tiet_len_lich');
        $this->dropJsonColumn('don_dat_can');
        $this->dropJsonColumn('danh_gia');
    }

    public function down(): void
    {
        foreach (['nguoi_dung', 'chi_tiet_len_lich', 'don_dat_can', 'danh_gia'] as $tableName) {
            if (Schema::hasTable($tableName) && ! Schema::hasColumn($tableName, 'du_lieu_json')) {
                Schema::table($tableName, function (Blueprint $table): void {
                    $table->json('du_lieu_json')->nullable();
                });
            }
        }
    }

    private function migrateUserJson(): void
    {
        if (! Schema::hasTable('nguoi_dung') || ! Schema::hasColumn('nguoi_dung', 'du_lieu_json')) {
            return;
        }

        DB::table('nguoi_dung')
            ->select(['id', 'du_lieu_json', 'so_dien_thoai', 'gioi_tinh', 'ngay_sinh', 'quoc_tich', 'dia_chi', 'anh_dai_dien'])
            ->orderBy('id')
            ->chunkById(100, function ($rows): void {
                foreach ($rows as $row) {
                    $payload = $this->decodeJson($row->du_lieu_json);
                    if ($payload === []) {
                        continue;
                    }

                    DB::table('nguoi_dung')->where('id', $row->id)->update([
                        'so_dien_thoai' => $row->so_dien_thoai ?: ($payload['phone'] ?? null),
                        'gioi_tinh' => $row->gioi_tinh ?: ($payload['gender'] ?? null),
                        'ngay_sinh' => $row->ngay_sinh ?: ($payload['dob'] ?? null),
                        'quoc_tich' => $row->quoc_tich ?: ($payload['nationality'] ?? null),
                        'dia_chi' => $row->dia_chi ?: ($payload['address'] ?? null),
                        'anh_dai_dien' => $row->anh_dai_dien ?: ($payload['avatar'] ?? null),
                    ]);
                }
            });
    }

    private function migrateBookingJson(): void
    {
        if (! Schema::hasTable('don_dat_can') || ! Schema::hasColumn('don_dat_can', 'du_lieu_json')) {
            return;
        }

        DB::table('don_dat_can')
            ->select(['id', 'du_lieu_json', 'ma_giam_gia_id'])
            ->orderBy('id')
            ->chunkById(100, function ($rows): void {
                foreach ($rows as $row) {
                    $payload = $this->decodeJson($row->du_lieu_json);
                    if ($payload === []) {
                        continue;
                    }

                    $couponId = $row->ma_giam_gia_id;
                    $couponCode = $payload['couponCode'] ?? $payload['coupon_code'] ?? null;
                    if (! $couponId && $couponCode) {
                        $couponId = DB::table('ma_giam_gia')
                            ->where('ma', strtoupper(trim((string) $couponCode)))
                            ->value('id');
                    }

                    DB::table('don_dat_can')->where('id', $row->id)->update([
                        'ma_giam_gia_id' => $couponId,
                        'kieu_dat' => $payload['bookingType'] ?? null,
                        'gio_nhan_tra' => $payload['arrivalTime'] ?? null,
                        'thong_tin_hoan_coc' => $payload['refundInfo'] ?? null,
                        'trang_thai_huy_muc_tieu' => $payload['cancelTargetStatus'] ?? null,
                        'duoc_hoan_coc' => (bool) ($payload['cancelRefundEligible'] ?? false),
                        'so_tien_hoan_coc' => max(0, (int) ($payload['cancelRefundAmount'] ?? 0)),
                        'so_ngay_chinh_sach_huy' => isset($payload['cancelPolicyDays']) ? max(0, (int) $payload['cancelPolicyDays']) : null,
                        'danh_gia_vi_pham' => (bool) ($payload['reviewViolated'] ?? false),
                    ]);
                }
            });
    }

    private function dropJsonColumn(string $tableName): void
    {
        if (Schema::hasTable($tableName) && Schema::hasColumn($tableName, 'du_lieu_json')) {
            Schema::table($tableName, function (Blueprint $table): void {
                $table->dropColumn('du_lieu_json');
            });
        }
    }

    private function decodeJson(mixed $value): array
    {
        if (is_array($value)) {
            return $value;
        }

        if (! is_string($value) || trim($value) === '') {
            return [];
        }

        $decoded = json_decode($value, true);
        return is_array($decoded) ? $decoded : [];
    }
};
