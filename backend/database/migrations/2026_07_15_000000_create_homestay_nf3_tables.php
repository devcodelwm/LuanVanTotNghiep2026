<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tien_ich', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();
            $table->string('ma_tien_ich', 50)->unique();
            $table->string('ten_tien_ich');
            $table->string('icon', 50)->nullable();
            $table->timestamps();
        });

        Schema::create('loai_homestay', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();
            $table->string('ten_loai');
            $table->text('mo_ta')->nullable();
            $table->unsignedSmallInteger('suc_chua')->default(1);
            $table->unsignedSmallInteger('so_phong_ngu')->default(1);
            $table->unsignedSmallInteger('so_phong_tam')->default(1);
            $table->unsignedInteger('dien_tich')->nullable();
            $table->unsignedBigInteger('gia_goc');
            $table->string('icon', 50)->nullable();
            $table->decimal('gia_tri_phu_thu_cuoi_tuan', 15, 2)->default(0);
            $table->decimal('gia_tri_phu_thu_ngay_le', 15, 2)->default(0);
            $table->string('trang_thai', 30)->default('hoat_dong');
            $table->timestamps();
        });

        Schema::create('loai_homestay_tien_ich', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->foreignId('loai_homestay_id')->constrained('loai_homestay')->cascadeOnDelete();
            $table->foreignId('tien_ich_id')->constrained('tien_ich')->cascadeOnDelete();
            $table->primary(['loai_homestay_id', 'tien_ich_id'], 'pk_loai_tien_ich');
        });

        Schema::create('can_homestay', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();
            $table->foreignId('loai_homestay_id')->constrained('loai_homestay')->cascadeOnUpdate()->restrictOnDelete();
            $table->string('ten_can', 255)->unique();
            $table->string('trang_thai', 30)->default('hoat_dong');
            $table->timestamps();
        });

        Schema::create('anh_can_homestay', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();
            $table->foreignId('can_homestay_id')->constrained('can_homestay')->cascadeOnDelete();
            $table->longText('duong_dan');
            $table->boolean('la_anh_chinh')->default(false);
            $table->unsignedSmallInteger('thu_tu')->default(0);
            $table->timestamps();
        });

        Schema::create('gia_theo_thang', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();
            $table->unsignedTinyInteger('thang')->unique();
            $table->decimal('ty_le_dieu_chinh', 5, 2)->default(0);
            $table->timestamps();
        });

        Schema::create('ngay_le', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();
            $table->string('ten_ngay_le');
            $table->date('ngay_bat_dau')->nullable();
            $table->date('ngay_ket_thuc')->nullable();
            $table->boolean('lap_lai_hang_nam')->default(false);
            $table->text('ghi_chu')->nullable();
            $table->timestamps();
        });

        Schema::create('bao_tri_can', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();
            $table->foreignId('can_homestay_id')->constrained('can_homestay')->cascadeOnDelete();
            $table->date('ngay_bat_dau');
            $table->date('ngay_ket_thuc');
            $table->text('ly_do')->nullable();
            $table->string('trang_thai', 30)->default('dang_len_lich');
            $table->timestamps();
        });

        Schema::create('ma_giam_gia', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();
            $table->string('ma', 50)->unique();
            $table->string('loai_giam_gia', 20)->default('phan_tram');
            $table->decimal('gia_tri_giam_gia', 12, 2);
            $table->unsignedBigInteger('gia_tri_don_toi_thieu')->default(0);
            $table->unsignedBigInteger('muc_giam_toi_da')->default(0);
            $table->date('ngay_bat_dau')->nullable();
            $table->date('ngay_ket_thuc')->nullable();
            $table->unsignedInteger('gioi_han_su_dung')->nullable();
            $table->string('trang_thai', 30)->default('hoat_dong');
            $table->timestamps();
        });

        Schema::create('len_lich', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();
            $table->foreignId('nguoi_dung_id')->constrained('nguoi_dung')->cascadeOnDelete();
            $table->string('trang_thai', 30)->default('dang_mo');
            $table->timestamps();
            $table->unique(['nguoi_dung_id', 'trang_thai'], 'uq_len_lich_nguoi_dung_trang_thai');
        });

        Schema::create('chi_tiet_len_lich', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();
            $table->foreignId('len_lich_id')->constrained('len_lich')->cascadeOnDelete();
            $table->foreignId('can_homestay_id')->constrained('can_homestay')->cascadeOnUpdate()->restrictOnDelete();
            $table->date('ngay_nhan');
            $table->date('ngay_tra');
            $table->timestamps();
            $table->unique(['len_lich_id', 'can_homestay_id', 'ngay_nhan', 'ngay_tra'], 'uq_chi_tiet_len_lich_can_ngay');
        });

        Schema::create('don_dat_can', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();
            $table->string('ma_don', 30)->unique();
            $table->foreignId('nguoi_dung_id')->nullable()->constrained('nguoi_dung')->nullOnDelete();
            $table->foreignId('ma_giam_gia_id')->nullable()->constrained('ma_giam_gia')->nullOnDelete();
            $table->string('ho_ten_khach');
            $table->string('email_khach', 191);
            $table->string('so_dien_thoai_khach', 20);
            $table->string('quoc_tich', 80)->nullable();
            $table->text('ghi_chu')->nullable();
            $table->date('ngay_nhan');
            $table->date('ngay_tra');
            $table->unsignedSmallInteger('so_dem');
            $table->unsignedSmallInteger('so_khach')->default(1);
            $table->unsignedBigInteger('tong_tien_goc')->default(0);
            $table->unsignedBigInteger('phu_thu_cuoi_tuan')->default(0);
            $table->unsignedBigInteger('phu_thu_ngay_le')->default(0);
            $table->unsignedBigInteger('tien_giam')->default(0);
            $table->unsignedBigInteger('thue_vat')->default(0);
            $table->unsignedBigInteger('tong_thanh_toan')->default(0);
            $table->unsignedTinyInteger('phan_tram_coc')->default(30);
            $table->unsignedBigInteger('tien_da_coc')->default(0);
            $table->string('phuong_thuc_thanh_toan', 50)->nullable();
            $table->string('trang_thai', 50)->default('cho_thanh_toan');
            $table->string('kieu_dat', 20)->nullable();
            $table->string('gio_nhan_tra', 120)->nullable();
            $table->text('thong_tin_hoan_coc')->nullable();
            $table->string('trang_thai_huy_muc_tieu', 50)->nullable();
            $table->boolean('duoc_hoan_coc')->default(false);
            $table->unsignedBigInteger('so_tien_hoan_coc')->default(0);
            $table->unsignedSmallInteger('so_ngay_chinh_sach_huy')->nullable();
            $table->boolean('danh_gia_vi_pham')->default(false);
            $table->boolean('dat_tai_quay')->default(false);
            $table->timestamp('thoi_gian_dat')->nullable();
            $table->timestamps();
        });

        Schema::create('chi_tiet_don_dat_can', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();
            $table->foreignId('don_dat_can_id')->constrained('don_dat_can')->cascadeOnDelete();
            $table->foreignId('can_homestay_id')->constrained('can_homestay')->cascadeOnUpdate()->restrictOnDelete();
            $table->unsignedSmallInteger('so_dem');
            $table->unsignedBigInteger('don_gia_binh_quan')->default(0);
            $table->unsignedBigInteger('tong_tien_goc')->default(0);
            $table->unsignedBigInteger('phu_thu_cuoi_tuan')->default(0);
            $table->unsignedBigInteger('phu_thu_ngay_le')->default(0);
            $table->unsignedBigInteger('thanh_tien')->default(0);
            $table->timestamps();
        });

        Schema::create('danh_gia', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();
            $table->foreignId('don_dat_can_id')->nullable()->constrained('don_dat_can')->nullOnDelete();
            $table->foreignId('nguoi_dung_id')->nullable()->constrained('nguoi_dung')->nullOnDelete();
            $table->foreignId('can_homestay_id')->nullable()->constrained('can_homestay')->nullOnDelete();
            $table->unsignedTinyInteger('so_sao');
            $table->text('noi_dung')->nullable();
            $table->boolean('bi_khoa')->default(false);
            $table->boolean('vi_pham')->default(false);
            $table->timestamp('ngay_danh_gia')->nullable();
            $table->timestamps();
        });

        Schema::create('anh_danh_gia', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->id();
            $table->foreignId('danh_gia_id')->constrained('danh_gia')->cascadeOnDelete();
            $table->longText('duong_dan');
            $table->unsignedSmallInteger('thu_tu')->default(0);
            $table->timestamps();
        });

        Schema::create('yeu_thich_can', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->foreignId('nguoi_dung_id')->constrained('nguoi_dung')->cascadeOnDelete();
            $table->foreignId('can_homestay_id')->constrained('can_homestay')->cascadeOnDelete();
            $table->timestamps();
            $table->primary(['nguoi_dung_id', 'can_homestay_id'], 'pk_yeu_thich_can');
        });

        $this->addMySqlCheckConstraints();
    }

    private function addMySqlCheckConstraints(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            return;
        }

        $statements = [
            'ALTER TABLE bao_tri_can ADD CONSTRAINT chk_bao_tri_khoang_ngay CHECK (ngay_ket_thuc >= ngay_bat_dau)',
            'ALTER TABLE chi_tiet_don_dat_can ADD CONSTRAINT chk_chi_tiet_don_so_dem CHECK (so_dem > 0)',
            'ALTER TABLE chi_tiet_len_lich ADD CONSTRAINT chk_chi_tiet_len_lich_ngay CHECK (ngay_tra > ngay_nhan)',
            'ALTER TABLE danh_gia ADD CONSTRAINT chk_danh_gia_so_sao CHECK (so_sao BETWEEN 1 AND 5)',
            'ALTER TABLE don_dat_can ADD CONSTRAINT chk_don_dat_khoang_ngay CHECK (ngay_tra > ngay_nhan)',
            'ALTER TABLE don_dat_can ADD CONSTRAINT chk_don_dat_so_dem CHECK (so_dem > 0)',
            'ALTER TABLE don_dat_can ADD CONSTRAINT chk_don_dat_so_khach CHECK (so_khach > 0)',
            'ALTER TABLE don_dat_can ADD CONSTRAINT chk_don_dat_phan_tram_coc CHECK (phan_tram_coc BETWEEN 0 AND 100)',
            'ALTER TABLE don_dat_can ADD CONSTRAINT chk_don_dat_tien_coc CHECK (tien_da_coc <= tong_thanh_toan)',
            'ALTER TABLE don_dat_can ADD CONSTRAINT chk_don_dat_tien_hoan CHECK (so_tien_hoan_coc <= tien_da_coc)',
            'ALTER TABLE gia_theo_thang ADD CONSTRAINT chk_gia_thang CHECK (thang BETWEEN 1 AND 12)',
            'ALTER TABLE gia_theo_thang ADD CONSTRAINT chk_gia_ty_le CHECK (ty_le_dieu_chinh BETWEEN -100.00 AND 500.00)',
            'ALTER TABLE loai_homestay ADD CONSTRAINT chk_loai_suc_chua CHECK (suc_chua > 0)',
            'ALTER TABLE loai_homestay ADD CONSTRAINT chk_loai_so_phong_ngu CHECK (so_phong_ngu > 0)',
            'ALTER TABLE loai_homestay ADD CONSTRAINT chk_loai_so_phong_tam CHECK (so_phong_tam > 0)',
            'ALTER TABLE loai_homestay ADD CONSTRAINT chk_loai_phu_thu_cuoi_tuan_khong_am CHECK (gia_tri_phu_thu_cuoi_tuan >= 0)',
            'ALTER TABLE loai_homestay ADD CONSTRAINT chk_loai_phu_thu_ngay_le_khong_am CHECK (gia_tri_phu_thu_ngay_le >= 0)',
            'ALTER TABLE loai_homestay ADD CONSTRAINT chk_loai_phu_thu_cuoi_tuan CHECK (gia_tri_phu_thu_cuoi_tuan <= 100)',
            'ALTER TABLE loai_homestay ADD CONSTRAINT chk_loai_phu_thu_ngay_le CHECK (gia_tri_phu_thu_ngay_le <= 100)',
            "ALTER TABLE ma_giam_gia ADD CONSTRAINT chk_ma_giam_gia_phan_tram CHECK (loai_giam_gia <> 'phan_tram' OR gia_tri_giam_gia BETWEEN 0 AND 100)",
            'ALTER TABLE ma_giam_gia ADD CONSTRAINT chk_ma_giam_gia_ngay CHECK (ngay_ket_thuc IS NULL OR ngay_bat_dau IS NULL OR ngay_ket_thuc >= ngay_bat_dau)',
            'ALTER TABLE ngay_le ADD CONSTRAINT chk_ngay_le_du_lieu CHECK (ngay_bat_dau IS NOT NULL AND ngay_ket_thuc IS NOT NULL)',
            'ALTER TABLE ngay_le ADD CONSTRAINT chk_ngay_le_khoang_ngay CHECK (ngay_ket_thuc >= ngay_bat_dau)',
        ];

        foreach ($statements as $statement) {
            DB::statement($statement);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('yeu_thich_can');
        Schema::dropIfExists('anh_danh_gia');
        Schema::dropIfExists('danh_gia');
        Schema::dropIfExists('chi_tiet_don_dat_can');
        Schema::dropIfExists('don_dat_can');
        Schema::dropIfExists('chi_tiet_len_lich');
        Schema::dropIfExists('len_lich');
        Schema::dropIfExists('ma_giam_gia');
        Schema::dropIfExists('bao_tri_can');
        Schema::dropIfExists('ngay_le');
        Schema::dropIfExists('gia_theo_thang');
        Schema::dropIfExists('anh_can_homestay');
        Schema::dropIfExists('can_homestay');
        Schema::dropIfExists('loai_homestay_tien_ich');
        Schema::dropIfExists('loai_homestay');
        Schema::dropIfExists('tien_ich');
    }
};
