<!doctype html>
<html lang="vi">
<body style="font-family:Arial,sans-serif;color:#263238;line-height:1.6">
    <h2>Xác nhận đặt phòng {{ $booking->ma_don }}</h2>
    <p>Xin chào {{ $booking->ho_ten_khach }}, đơn đặt phòng của bạn đã được ghi nhận.</p>
    <p>Nhận phòng: {{ optional($booking->ngay_nhan)->format('d/m/Y') }}<br>
       Trả phòng: {{ optional($booking->ngay_tra)->format('d/m/Y') }}<br>
       Tổng thanh toán: {{ number_format((int) $booking->tong_thanh_toan, 0, ',', '.') }} VND</p>
    @if ($generatedPassword)
        <p>Tài khoản đăng nhập: {{ $booking->email_khach }}<br>Mật khẩu tạm thời: <strong>{{ $generatedPassword }}</strong></p>
    @endif
</body>
</html>
