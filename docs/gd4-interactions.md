# GĐ4 · Tương tác và vận hành
- Người đăng nhập lưu/bỏ lưu, xem `/da-luu`. Tin hết hạn hay bị ẩn chỉ hiện lời báo, không lộ lại nội dung.
- Một báo cáo mỗi tài khoản/tin. Admin xem và xử lý tại `/admin/bao-cao`; xử lý không tự ẩn tin. Dùng chức năng ẩn có lý do nếu cần.
- Chủ trọ lưu/gỡ số trên trang sửa tin. Số điện thoại được lưu trong schema riêng. Tin mẫu, hết hạn, đã thuê, chưa duyệt hoặc bị ẩn không trả số. Người đăng nhập phải bấm xem; tối đa năm lượt trong một phút, giới hạn tại DB theo tài khoản. Không đưa số vào nội dung công khai/metadata. Không dán số cá nhân vào phần mô tả công khai.
- Tin hết hạn có nhãn trong trang chủ trọ; bấm Cập nhật tình trạng để xác nhận lại mà không sửa bản duyệt.
- Kiểm thử quyền bằng `supabase/tests/room-interactions.sql` trên local; tất cả fixture rollback.

## Kiểm thử GĐ4

- Chuẩn bị Supabase local có dữ liệu kiểm thử theo README, áp dụng migration GĐ4 vào môi trường kiểm thử, rồi build app.
- Chạy `pnpm exec playwright test tests/e2e/interactions.spec.ts`. Ca này dùng ba vai trò, kiểm tra phòng đã lưu từ Góc sinh viên, liên hệ chỉ hiện sau khi bấm, báo cáo do quản trị xử lý không tự ẩn tin, và chủ trọ cập nhật tin hết hạn để hiện lại mà vẫn giữ trạng thái đã duyệt.
- Bài SQL xác minh danh sách lưu chỉ thuộc tài khoản tương ứng, sinh viên không đọc hàng chờ báo cáo, báo cáo trùng bị từ chối, số liên hệ của tin chưa duyệt/đã ẩn không trả ra, và lượt xem thứ sáu trong một phút bị chặn.
