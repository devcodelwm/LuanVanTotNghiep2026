<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\BookingDetail;
use App\Models\HomestayUnit;
use App\Models\Review;
use App\Models\User;
use App\Services\IdentityService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ImageStorageTest extends TestCase
{
    use RefreshDatabase;

    public function test_manager_can_add_edit_remove_and_delete_homestay_image_files(): void
    {
        Storage::fake('public');
        $this->seed();

        $created = $this->withHomerUser('manager@homer.com')
            ->post('/api/v1/can-homestay', [
                'loai_homestay_id' => 1,
                'ten_can' => 'IMAGE-CRUD-01',
                'trang_thai' => 'hoat_dong',
                'sync_images' => '1',
                'image_files' => [
                    UploadedFile::fake()->image('front.jpg', 800, 600)->size(500),
                ],
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonCount(1, 'data.images');

        $unitId = (int) $created->json('data.id');
        $firstUrl = (string) $created->json('data.images.0');
        $firstPath = (string) DB::table('anh_can_homestay')
            ->where('can_homestay_id', $unitId)
            ->value('duong_dan');

        $this->assertStringStartsWith('homestays/', $firstPath);
        $this->assertStringContainsString('/storage/'.$firstPath, $firstUrl);
        $this->assertStringNotContainsString('data:image/', $firstPath);
        Storage::disk('public')->assertExists($firstPath);

        $updated = $this->withHomerUser('manager@homer.com')
            ->post('/api/v1/can-homestay', [
                'id' => $unitId,
                'loai_homestay_id' => 1,
                'ten_can' => 'IMAGE-CRUD-01',
                'trang_thai' => 'hoat_dong',
                'sync_images' => '1',
                'existing_images' => [$firstUrl],
                'image_files' => [
                    UploadedFile::fake()->image('inside.png', 800, 600)->size(500),
                ],
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonCount(2, 'data.images');

        $secondUrl = (string) $updated->json('data.images.1');
        $secondPath = (string) DB::table('anh_can_homestay')
            ->where('can_homestay_id', $unitId)
            ->orderBy('thu_tu')
            ->skip(1)
            ->value('duong_dan');

        $this->assertStringStartsWith('homestays/', $secondPath);
        $this->assertStringContainsString('/storage/'.$secondPath, $secondUrl);
        Storage::disk('public')->assertExists($firstPath);
        Storage::disk('public')->assertExists($secondPath);

        $this->withHomerUser('manager@homer.com')
            ->post('/api/v1/can-homestay', [
                'id' => $unitId,
                'loai_homestay_id' => 1,
                'ten_can' => 'IMAGE-CRUD-01',
                'trang_thai' => 'hoat_dong',
                'sync_images' => '1',
                'existing_images' => [$secondUrl],
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonCount(1, 'data.images');

        Storage::disk('public')->assertMissing($firstPath);
        Storage::disk('public')->assertExists($secondPath);
        $this->assertDatabaseMissing('anh_can_homestay', ['duong_dan' => $firstPath]);

        $this->withHomerUser('manager@homer.com')
            ->deleteJson('/api/v1/can-homestay/'.$unitId)
            ->assertOk()
            ->assertJsonPath('deleted', true);

        Storage::disk('public')->assertMissing($secondPath);
        $this->assertDatabaseMissing('can_homestay', ['id' => $unitId]);
    }

    public function test_user_can_upload_replace_and_remove_avatar_file(): void
    {
        Storage::fake('public');
        $this->seed();

        $firstResponse = $this->withHomerUser('user@homer.com')
            ->post('/api/v1/profile', [
                'email' => 'user@homer.com',
                'avatar_file' => UploadedFile::fake()->image('avatar-one.jpg', 300, 300)->size(300),
            ], ['Accept' => 'application/json'])
            ->assertOk();

        $user = User::query()->where('email', 'user@homer.com')->firstOrFail();
        $firstPath = (string) $user->getRawOriginal('anh_dai_dien');
        $this->assertStringStartsWith('avatars/', $firstPath);
        $this->assertStringContainsString('/storage/'.$firstPath, (string) $firstResponse->json('data.avatar'));
        Storage::disk('public')->assertExists($firstPath);

        $this->withHomerUser('user@homer.com')
            ->post('/api/v1/profile', [
                'email' => 'user@homer.com',
                'avatar_file' => UploadedFile::fake()->image('avatar-two.png', 300, 300)->size(300),
            ], ['Accept' => 'application/json'])
            ->assertOk();

        $secondPath = (string) $user->fresh()->getRawOriginal('anh_dai_dien');
        $this->assertNotSame($firstPath, $secondPath);
        Storage::disk('public')->assertMissing($firstPath);
        Storage::disk('public')->assertExists($secondPath);

        $this->withHomerUser('user@homer.com')
            ->post('/api/v1/profile', [
                'email' => 'user@homer.com',
                'remove_avatar' => '1',
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.avatar', null);

        $this->assertNull($user->fresh()->getRawOriginal('anh_dai_dien'));
        Storage::disk('public')->assertMissing($secondPath);
    }

    public function test_user_can_add_edit_and_delete_review_image_files(): void
    {
        Storage::fake('public');
        $this->seed();

        $user = User::query()->where('email', 'user@homer.com')->firstOrFail();
        $booking = $this->createBookingFor($user, 'HM-IMAGE-REVIEW');

        $created = $this->withHomerUser('user@homer.com')
            ->post('/api/v1/reviews', [
                'review' => [
                    'bookingCode' => $booking->ma_don,
                    'stars' => 5,
                    'comment' => 'Anh dau tien',
                ],
                'image_files' => [
                    UploadedFile::fake()->image('review-one.jpg', 640, 480)->size(300),
                ],
            ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonCount(1, 'data.images');

        $reviewId = (int) $created->json('data.id');
        $firstUrl = (string) $created->json('data.images.0');
        $firstPath = (string) DB::table('anh_danh_gia')
            ->where('danh_gia_id', $reviewId)
            ->value('duong_dan');

        $this->assertStringStartsWith('reviews/', $firstPath);
        $this->assertStringContainsString('/storage/'.$firstPath, $firstUrl);
        Storage::disk('public')->assertExists($firstPath);

        $updated = $this->withHomerUser('user@homer.com')
            ->post('/api/v1/reviews', [
                'review' => [
                    'bookingCode' => $booking->ma_don,
                    'stars' => 4,
                    'comment' => 'Da sua va them anh',
                    'images' => [$firstUrl],
                ],
                'image_files' => [
                    UploadedFile::fake()->image('review-two.png', 640, 480)->size(300),
                ],
            ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonCount(2, 'data.images');

        $secondUrl = (string) $updated->json('data.images.1');
        $secondPath = (string) DB::table('anh_danh_gia')
            ->where('danh_gia_id', $reviewId)
            ->orderBy('thu_tu')
            ->skip(1)
            ->value('duong_dan');

        Storage::disk('public')->assertExists($firstPath);
        Storage::disk('public')->assertExists($secondPath);

        $this->withHomerUser('user@homer.com')
            ->post('/api/v1/reviews', [
                'review' => [
                    'bookingCode' => $booking->ma_don,
                    'stars' => 4,
                    'comment' => 'Chi giu anh thu hai',
                    'images' => [$secondUrl],
                ],
            ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonCount(1, 'data.images');

        $this->assertDatabaseMissing('anh_danh_gia', ['duong_dan' => $firstPath]);
        $this->assertDatabaseHas('anh_danh_gia', ['duong_dan' => $secondPath]);

        $this->withHomerUser('manager@homer.com')
            ->deleteJson('/api/v1/reviews/'.$reviewId)
            ->assertOk()
            ->assertJsonPath('deleted', true);

        Storage::disk('public')->assertMissing($firstPath);
        Storage::disk('public')->assertMissing($secondPath);
        $this->assertDatabaseMissing('danh_gia', ['id' => $reviewId]);
    }

    public function test_base64_migration_command_converts_existing_database_values_to_paths(): void
    {
        Storage::fake('public');
        $this->seed();

        $dataUrl = 'data:image/png;base64,'
            .'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z4mEAAAAASUVORK5CYII=';
        $user = User::query()->where('email', 'user@homer.com')->firstOrFail();
        $unit = HomestayUnit::query()->with('images')->firstOrFail();
        $booking = $this->createBookingFor($user, 'HM-LEGACY-IMAGE');
        $review = Review::query()->create([
            'don_dat_can_id' => $booking->id,
            'nguoi_dung_id' => $user->id,
            'can_homestay_id' => $unit->id,
            'so_sao' => 5,
            'noi_dung' => 'Anh Base64 cu',
            'ngay_danh_gia' => now(),
        ]);
        $reviewImageId = DB::table('anh_danh_gia')->insertGetId([
            'danh_gia_id' => $review->id,
            'duong_dan' => $dataUrl,
            'thu_tu' => 1,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $unitImageId = $unit->images->firstOrFail()->id;
        DB::table('anh_can_homestay')->where('id', $unitImageId)->update(['duong_dan' => $dataUrl]);
        $user->update(['anh_dai_dien' => $dataUrl]);

        $this->artisan('images:migrate-to-storage --dry-run')
            ->expectsOutputToContain('Dry run: tim thay 3 anh Base64.')
            ->assertExitCode(0);
        $this->assertSame($dataUrl, DB::table('nguoi_dung')->where('id', $user->id)->value('anh_dai_dien'));

        $this->artisan('images:migrate-to-storage')->assertExitCode(0);

        $paths = [
            (string) DB::table('anh_can_homestay')->where('id', $unitImageId)->value('duong_dan'),
            (string) DB::table('anh_danh_gia')->where('id', $reviewImageId)->value('duong_dan'),
            (string) DB::table('nguoi_dung')->where('id', $user->id)->value('anh_dai_dien'),
        ];

        $this->assertStringStartsWith('homestays/', $paths[0]);
        $this->assertStringStartsWith('reviews/', $paths[1]);
        $this->assertStringStartsWith('avatars/', $paths[2]);
        foreach ($paths as $path) {
            $this->assertStringNotContainsString('data:image/', $path);
            Storage::disk('public')->assertExists($path);
        }
    }

    private function createBookingFor(User $user, string $code): Booking
    {
        $booking = Booking::query()->create([
            'ma_don' => $code,
            'nguoi_dung_id' => $user->id,
            'ho_ten_khach' => $user->ho_ten,
            'email_khach' => $user->email,
            'so_dien_thoai_khach' => '0900000000',
            'ngay_nhan' => '2026-08-01',
            'ngay_tra' => '2026-08-02',
            'so_dem' => 1,
            'so_khach' => 1,
            'trang_thai' => 'hoan_thanh',
        ]);

        BookingDetail::query()->create([
            'don_dat_can_id' => $booking->id,
            'can_homestay_id' => 1,
            'so_dem' => 1,
            'don_gia_binh_quan' => 800000,
            'tong_tien_goc' => 800000,
            'thanh_tien' => 800000,
        ]);

        return $booking->fresh('details');
    }

    private function withHomerUser(string $email): self
    {
        $user = User::query()->where('email', $email)->firstOrFail();
        $cookieValue = app(IdentityService::class)->authToken($user);

        return $this->withCredentials()->withUnencryptedCookie('homer_auth', $cookieValue);
    }
}
