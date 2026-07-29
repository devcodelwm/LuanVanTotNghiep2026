<!doctype html>
<html lang="vi">
<body style="font-family:Arial,sans-serif;color:#263238;line-height:1.6">
    <h2>Tài khoản Homer đã được tạo</h2>
    <p>Xin chào {{ $booking->ho_ten_khach }}, hệ thống đã tạo tài khoản từ email dùng để đặt phòng.</p>
    <p>
        Email đăng nhập: <strong>{{ $booking->email_khach }}</strong><br>
        Mật khẩu tạm thời: <strong>{{ $password }}</strong>
    </p>
    <p>Đơn đặt phòng của bạn: <strong>{{ $booking->ma_don }}</strong>.</p>
    <p>Vui lòng đăng nhập và đổi mật khẩu sau lần đăng nhập đầu tiên.</p>
</body>
</html>
