# GĐ2 · Đăng và duyệt tin phòng

## Luồng thử

1. Chủ trọ dùng khu /chu-tro để nhập mô tả, chi phí, vị trí khu vực xấp xỉ và tối đa ba ảnh. Tin mới chuyển vào hàng chờ. Vai trò Sinh viên trong GĐ1 vẫn không vào được khu chủ trọ.
2. Admin vào /admin, xem trước nội dung và ảnh, duyệt hoặc từ chối. Ẩn và từ chối cần lý do nội bộ. Hàm DB GĐ1 vẫn ghi nhật ký cùng giao dịch.
3. Khách thấy tin được duyệt ở /phong-tro. Trang chi tiết tách tiền cần khi vào khỏi chi phí tháng; ô trống là chưa biết, không đồng nghĩa miễn phí.
4. Chủ trọ cập nhật Còn phòng / Đã thuê mà không đổi kết quả duyệt. Nếu sửa nội dung, khách không còn thấy tin và ảnh cho đến khi duyệt lại.
5. Dùng seed minh họa khi thử trên Windows. Chưa cấu hình deploy, chưa tác động vào Supabase đã dùng nghiệm thu Gmail GĐ1.

## Riêng tư ảnh

Bucket listing-photos là private; khách, sinh viên, chủ trọ và admin đều không truy cập đối tượng trực tiếp hoặc tạo URL ký ở Storage. Mã server kiểm tra quyền sở hữu hoặc admin trước khi đọc ảnh chưa công khai. Ảnh công khai chỉ dùng route cùng origin; mỗi lượt đọc tái kiểm tra tin duyệt, chưa hết hạn và ảnh vẫn thuộc tin; response không cache và không qua bộ tối ưu ảnh Next. Bản tải lên được xoay theo EXIF, thu nhỏ và chuyển WebP bỏ metadata. Một ảnh đã được người khác lưu không thể thu hồi khỏi thiết bị của họ.

Storage dùng khóa server-only ở riêng lớp lưu ảnh. Tất cả kiểm tra phiên, ghi tin và duyệt vẫn chạy theo quyền người dùng qua RLS. Bản GĐ2 không thu số điện thoại hoặc địa chỉ chính xác; chức năng hiển thị liên hệ nằm ở GĐ4. Chưa có dọn ảnh nền định kỳ; ảnh bỏ khỏi tin không truy cập được qua route.

Bucket local do cấu hình Storage trong supabase/config.toml tạo. Nếu triển khai hosted về sau, tạo bucket listing-photos qua Storage Dashboard/API: Private, giới hạn 2 MiB, chỉ image/webp và không cấp policy đọc hoặc ghi trực tiếp.

## Nghiệm thu Windows

- Đã áp migration nghiệp vụ GĐ2 lên Supabase local, giữ dữ liệu cũ. Kiểm tra danh sách và trang chi tiết tin mẫu đều trả HTTP 200, hiển thị nhãn dữ liệu mẫu và chi phí.
- ESLint, TypeScript và bản build production đã đạt trước khi tách hàm xử lý ảnh; 33 ca unit đạt trên bản có hàm riêng, gồm JPEG xoay có EXIF giả lập được chuyển đúng chiều và bỏ metadata, cùng ca chặn SVG.
- 10 ca DB về quyền và dữ liệu đạt. Ca Storage không chạy được tới bước kiểm quyền: Docker chưa tải xong storage-api và gateway trả 503 khi dịch vụ vắng mặt. Local đã được khôi phục Auth/DB không kèm Storage. Có test E2E ảnh chờ chạy khi bật lại Storage; không xem đây là nghiệm thu upload online.
- Bản production cuối build và TypeScript đều đạt. Ca Edge độc lập trên bản production cổng 3010 đã qua: chủ trọ tạo tin không ảnh ở viewport 390 px, khách chưa thấy khi chờ, admin duyệt, khách đọc chi phí, admin ẩn và URL cũ không trả nội dung. Các lượt dev trước có timeout khi Next biên dịch; không ghi nhận toàn bộ hồi quy Edge đạt.

## Góc sinh viên
Sau đăng nhập thường, sinh viên vào /tai-khoan và thấy bảng tổng quan: lối nhanh tới phòng mới, danh sách công khai và hồ sơ. Trang danh sách và chi tiết có đường quay về góc sinh viên. Không bổ sung bộ lọc, bản đồ, lưu tin hay thay đổi vai trò. Bản thử Gmail cổng 3001 không thay đổi.

Góc sinh viên có công cụ tính chi phí/tháng, tiền cần khi vào và chênh lệch ngân sách; checklist dùng trong phiên trang; tên hiển thị lưu vào hồ sơ hiện có qua RLS. Không thu thông tin liên hệ mới.
