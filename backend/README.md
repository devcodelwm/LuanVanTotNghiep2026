# Homer Backend

Backend Laravel + MySQL cho demo homestay. Schema dùng tên bảng tiếng Việt không dấu theo `snake_case` và tách dữ liệu theo 3NF.

## Cấu hình database

Database mặc định trong `.env`:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=Homer
DB_USERNAME=root
DB_PASSWORD=
APP_TIMEZONE=Asia/Ho_Chi_Minh
```

Tạo database nếu chưa có:

```powershell
php -r "`$pdo = new PDO('mysql:host=127.0.0.1;port=3306;charset=utf8mb4', 'root', ''); `$pdo->exec('CREATE DATABASE IF NOT EXISTS Homer CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');"
```

Chạy migration và seed dữ liệu ảo từ React:

```powershell
php artisan migrate:fresh --seed
```

Chạy API:

```powershell
php artisan serve --host=127.0.0.1 --port=8000
```

## Bảng chính

- `vai_tro`, `nguoi_dung`
- `tien_ich`
- `loai_homestay`, `can_homestay`, `anh_can_homestay`
- `loai_homestay_tien_ich`
- `gia_theo_thang`, `ngay_le`, `bao_tri_can`
- `len_lich`, `chi_tiet_len_lich`
- `ma_giam_gia`, `don_dat_can`, `chi_tiet_don_dat_can`
- `danh_gia`, `anh_danh_gia`, `yeu_thich_can`

## API hiện có

```http
GET /api/v1/homestay
GET /api/v1/can-homestay/{id}
GET /api/v1/loai-homestay
GET /api/v1/metadata
GET /api/v1/tinh-gia?loai_homestay_id=1&check_in=2026-07-31&check_out=2026-08-01&so_luong=1
POST /api/v1/loai-homestay
DELETE /api/v1/loai-homestay/{id}
POST /api/v1/can-homestay
DELETE /api/v1/can-homestay/{id}
POST /api/v1/ngay-le
DELETE /api/v1/ngay-le/{id}
PUT /api/v1/gia-theo-thang
PUT /api/v1/ma-giam-gia
POST /api/v1/bao-tri-can
DELETE /api/v1/bao-tri-can/{id}
```

`/api/v1/tinh-gia` đã tính:

- giá theo tháng theo từng đêm lưu trú
- phụ thu cuối tuần cho đêm thứ Sáu/thứ Bảy
- phụ thu ngày lễ ưu tiên hơn cuối tuần
- VAT 8%

## Kiểm tra

```powershell
php artisan test
```

## Lưu trữ hình ảnh

Ảnh căn homestay, ảnh đánh giá và avatar được lưu thành file trong
`storage/app/public`. Database chỉ lưu path tương đối; API trả URL dạng
`http://<backend>/storage/<path>`.

Tạo public link sau khi cài dự án:

```powershell
php artisan storage:link
```

Chuyển dữ liệu Base64 cũ sang file/path:

```powershell
php artisan images:migrate-to-storage --dry-run
php artisan images:migrate-to-storage
```
