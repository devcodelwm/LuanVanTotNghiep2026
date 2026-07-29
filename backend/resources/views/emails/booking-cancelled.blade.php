<!doctype html>
<html lang="vi">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Thông báo hủy đơn {{ $booking->ma_don }}</title>
</head>
<body style="margin:0;background:#f5f7fa;font-family:Arial,Helvetica,sans-serif;color:#263238;line-height:1.6">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0">
        {{ $hostInitiated ? 'Homer thông báo hủy đơn đặt phòng' : 'Yêu cầu hủy đơn của bạn đã được duyệt' }} {{ $booking->ma_don }}.
    </div>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f5f7fa;padding:24px 12px">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background:#ffffff;border:1px solid #e3e8ee;border-radius:18px;overflow:hidden">
                    <tr>
                        <td style="background:#b90538;padding:24px 28px;color:#ffffff">
                            <div style="font-size:13px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase">Homer Complex</div>
                            <h1 style="margin:8px 0 0;font-size:24px;line-height:1.3">
                                {{ $hostInitiated ? 'Thông báo hủy đơn đặt phòng' : 'Yêu cầu hủy đã được duyệt' }}
                            </h1>
                        </td>
                    </tr>

                    <tr>
                        <td style="padding:28px">
                            <p style="margin:0 0 14px">Xin chào <strong>{{ $booking->ho_ten_khach }}</strong>,</p>

                            @if ($hostInitiated)
                                <p style="margin:0 0 18px">
                                    Homer rất tiếc phải thông báo đơn đặt phòng của bạn đã được hủy chủ động bởi bộ phận quản lý. Chúng tôi thành thật xin lỗi vì sự bất tiện này.
                                </p>
                            @else
                                <p style="margin:0 0 18px">
                                    Yêu cầu hủy đơn đặt phòng của bạn đã được bộ phận quản lý kiểm tra và chấp thuận. Chi tiết xử lý được ghi nhận bên dưới.
                                </p>
                            @endif

                            <div style="background:#fff1f3;border:1px solid #fecdd6;border-radius:12px;padding:14px 16px;margin-bottom:20px">
                                <div style="font-size:12px;color:#7f1d2d;text-transform:uppercase;font-weight:700">Mã đơn</div>
                                <div style="font-size:20px;color:#b90538;font-weight:800;margin-top:2px">{{ $booking->ma_don }}</div>
                                <div style="font-size:13px;color:#7f1d2d;margin-top:3px">Trạng thái: {{ $booking->trang_thai }}</div>
                            </div>

                            <h2 style="font-size:16px;margin:0 0 10px;color:#263238">Thông tin lưu trú</h2>
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-size:14px;margin-bottom:20px">
                                <tr>
                                    <td style="padding:8px 0;border-bottom:1px solid #edf0f2;color:#607078">Căn đã đặt</td>
                                    <td align="right" style="padding:8px 0;border-bottom:1px solid #edf0f2;font-weight:700">
                                        @forelse ($booking->details as $detail)
                                            {{ $detail->unit?->type?->ten_loai ? $detail->unit->type->ten_loai.' - ' : '' }}{{ $detail->unit?->ten_can ?? 'Căn #'.$detail->can_homestay_id }}{{ !$loop->last ? ', ' : '' }}
                                        @empty
                                            Chưa cập nhật
                                        @endforelse
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding:8px 0;border-bottom:1px solid #edf0f2;color:#607078">Nhận homestay</td>
                                    <td align="right" style="padding:8px 0;border-bottom:1px solid #edf0f2;font-weight:700">{{ optional($booking->ngay_nhan)->format('d/m/Y') }}</td>
                                </tr>
                                <tr>
                                    <td style="padding:8px 0;border-bottom:1px solid #edf0f2;color:#607078">Trả homestay</td>
                                    <td align="right" style="padding:8px 0;border-bottom:1px solid #edf0f2;font-weight:700">{{ optional($booking->ngay_tra)->format('d/m/Y') }}</td>
                                </tr>
                                <tr>
                                    <td style="padding:8px 0;border-bottom:1px solid #edf0f2;color:#607078">Thời gian lưu trú</td>
                                    <td align="right" style="padding:8px 0;border-bottom:1px solid #edf0f2;font-weight:700">{{ (int) $booking->so_dem }} đêm · {{ (int) $booking->so_khach }} khách</td>
                                </tr>
                            </table>

                            <h2 style="font-size:16px;margin:0 0 10px;color:#263238">Thông tin thanh toán và hoàn cọc</h2>
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-size:14px">
                                <tr>
                                    <td style="padding:8px 0;border-bottom:1px solid #edf0f2;color:#607078">Tổng giá trị đơn</td>
                                    <td align="right" style="padding:8px 0;border-bottom:1px solid #edf0f2;font-weight:700">{{ number_format((int) $booking->tong_thanh_toan, 0, ',', '.') }}đ</td>
                                </tr>
                                <tr>
                                    <td style="padding:8px 0;border-bottom:1px solid #edf0f2;color:#607078">Tiền cọc đã thanh toán</td>
                                    <td align="right" style="padding:8px 0;border-bottom:1px solid #edf0f2;font-weight:700">{{ number_format((int) $booking->tien_da_coc, 0, ',', '.') }}đ</td>
                                </tr>
                                <tr>
                                    <td style="padding:8px 0;color:#607078">Số tiền được hoàn</td>
                                    <td align="right" style="padding:8px 0;font-size:16px;font-weight:800;color:{{ $refunded ? '#16794b' : '#b90538' }}">{{ number_format($refundAmount, 0, ',', '.') }}đ</td>
                                </tr>
                            </table>

                            <div style="margin-top:18px;padding:14px 16px;border-radius:12px;background:{{ $refunded ? '#ecfdf3' : '#fff7ed' }};border:1px solid {{ $refunded ? '#bbf7d0' : '#fed7aa' }};color:{{ $refunded ? '#166534' : '#9a3412' }};font-size:13px">
                                <strong>Kết quả xử lý:</strong><br>
                                {{ $booking->thong_tin_hoan_coc ?: ($refunded ? 'Đơn được hủy và hoàn lại tiền cọc.' : 'Đơn được hủy và không hoàn lại tiền cọc theo chính sách áp dụng.') }}
                            </div>

                            @if ($refunded)
                                <p style="margin:16px 0 0;font-size:13px;color:#607078">
                                    Thời điểm tiền xuất hiện trong tài khoản có thể phụ thuộc vào ngân hàng hoặc phương thức thanh toán của bạn.
                                </p>
                            @endif

                            <p style="margin:24px 0 0;padding-top:18px;border-top:1px solid #edf0f2;font-size:13px;color:#607078">
                                Vui lòng giữ lại email này để đối chiếu khi cần hỗ trợ về đơn đặt phòng.
                            </p>
                        </td>
                    </tr>

                    <tr>
                        <td style="background:#f8fafc;padding:18px 28px;text-align:center;color:#7b8790;font-size:12px">
                            Email được gửi tự động từ hệ thống Homer Complex.
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
