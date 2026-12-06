# TrọTDMU: Luồng người đang thuê

- Quản trị mở **Quản lý hợp đồng và hóa đơn** từ `/admin`. Người thuê lấy mã liên kết trong **Hồ sơ** và đưa trực tiếp cho chủ trọ.
- Sau khi đối chiếu mã đúng người, quản trị lập bản ghi hợp đồng (tóm tắt, không phải PDF đã ký), nhập hóa đơn từng tháng bằng các chỉ số điện/nước đầu/cuối kỳ. Điền 0 cho khoản thực sự không thu. Hệ thống tự cộng tiền phòng, điện, nước, phí khác; tiền cọc nằm trong hợp đồng, không cộng vào hóa đơn tháng.
- Quản trị chỉ ghi nhận đã thu khi đã nhận tiền ở ngoài hệ thống. Không có thanh toán online.
- Khách chưa đăng nhập không đọc được hai bảng; tài khoản thông thường chỉ xem hồ sơ thuê gắn với chính mình. Tách hoàn toàn với danh sách phòng công khai.
- Hình trên trang chủ được ghi là minh họa. Tin mẫu không xuất hiện trong mục phòng thật trên trang chủ.
- Migration `20261206140000_tenant_portal.sql` chỉ áp dụng DB local để kiểm thử. Không đưa dữ liệu hộ gia đình thật lên host/repo. Không lưu số CCCD, tài khoản ngân hàng hay hợp đồng scan trong phần tóm tắt.
