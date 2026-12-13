# GĐ5 · Giao diện xác thực

- Đăng nhập, đăng ký và xác nhận email dùng bố cục chung: giới thiệu TrọTDMU bên trái, form bên phải. Trên điện thoại chỉ giữ phần nhận diện ngắn để form nằm gần đầu màn hình.
- Form có nút hiện/ẩn mật khẩu. Đăng ký yêu cầu nhập lại mật khẩu; server kiểm tra khớp và chỉ gửi email/mật khẩu (không gửi trường nhập lại) tới Supabase Auth.
- Giữ luồng xác nhận qua email, chuyển hướng và quyền mặc định sinh viên. Không thêm trường thông tin cá nhân hoặc cho chọn quyền khi đăng ký.
- [Ảnh đăng nhập](screenshots/guest-login.webp) · [Ảnh đăng ký](screenshots/guest-signup.webp)
