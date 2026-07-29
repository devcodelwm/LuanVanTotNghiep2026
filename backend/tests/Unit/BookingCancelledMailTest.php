<?php

namespace Tests\Unit;

use App\Mail\BookingCancelled;
use App\Models\Booking;
use Carbon\Carbon;
use Tests\TestCase;

class BookingCancelledMailTest extends TestCase
{
    public function test_approved_customer_cancellation_has_detailed_subject_and_refund_summary(): void
    {
        $mail = new BookingCancelled($this->booking([
            'trang_thai' => 'Đã hủy (Hoàn cọc)',
            'thong_tin_hoan_coc' => 'Đã hoàn trả tiền cọc (810.000đ)',
        ]));

        $this->assertFalse($mail->hostInitiated);
        $this->assertTrue($mail->refunded);
        $this->assertSame(810000, $mail->refundAmount);
        $this->assertSame('Yêu cầu hủy đơn HM-MAIL-CANCEL đã được duyệt - Homer', $mail->envelope()->subject);

        $html = $mail->render();
        $this->assertStringContainsString('Yêu cầu hủy đã được duyệt', $html);
        $this->assertStringContainsString('810.000đ', $html);
        $this->assertStringContainsString('23/07/2026', $html);
    }

    public function test_host_initiated_cancellation_has_an_apology_and_distinct_subject(): void
    {
        $mail = new BookingCancelled($this->booking([
            'trang_thai' => 'Đã hủy (Hoàn cọc)',
            'thong_tin_hoan_coc' => 'Đã hoàn trả toàn bộ tiền cọc do quản lý chủ động hủy đơn',
        ]));

        $this->assertTrue($mail->hostInitiated);
        $this->assertSame('Thông báo hủy đơn đặt phòng HM-MAIL-CANCEL - Homer', $mail->envelope()->subject);

        $html = $mail->render();
        $this->assertStringContainsString('hủy chủ động bởi bộ phận quản lý', $html);
        $this->assertStringContainsString('thành thật xin lỗi', $html);
    }

    private function booking(array $overrides = []): Booking
    {
        $booking = new Booking(array_merge([
            'ma_don' => 'HM-MAIL-CANCEL',
            'ho_ten_khach' => 'Nguyễn Văn A',
            'email_khach' => 'customer@example.com',
            'ngay_nhan' => Carbon::parse('2026-07-23'),
            'ngay_tra' => Carbon::parse('2026-07-24'),
            'so_dem' => 1,
            'so_khach' => 2,
            'tong_thanh_toan' => 2700000,
            'tien_da_coc' => 810000,
        ], $overrides));
        $booking->setRelation('details', collect());

        return $booking;
    }
}
