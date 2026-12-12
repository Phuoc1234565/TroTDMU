# GĐ3 · Tìm phòng trọ

- Khách mở `/phong-tro`, nhập từ khóa tiếng Việt có hoặc không dấu (kể cả đ/d), khu vực, tiền thuê trần, tiện nghi, cơ sở và bán kính. Bấm áp dụng; URL giữ bộ lọc và trạng thái. Phân trang 12 tin; sắp bằng giá, thời gian hoặc khoảng cách (nếu trùng dùng ID tiebreak).
- Truy vấn `room_search` chạy bằng quyền gọi của khách, chỉ đọc projection `public_listings`, lọc trước phân trang. Tin chờ duyệt, bị ẩn hoặc hết hạn không xuất hiện. Thay tiện nghi trên tin đã duyệt đưa tin về chờ duyệt.
- PostGIS tính đường chim bay tới cơ sở gắn trên tin. Vị trí phòng làm tròn theo quy tắc GĐ1/GĐ2; chỉ xem như ước tính, không phải lộ trình hay số nhà. Tin mẫu tiếp tục dùng mốc thử, không giả là cổng trường đã đo.
- Sơ đồ SVG vẽ ngay trong app, không gửi tọa độ lên dịch vụ bên ngoài. Danh sách vẫn xem được nếu thiếu tọa độ hoặc không dùng sơ đồ. Không phải bản đồ dẫn đường.
- Chi tiết giữ tổng tiền vào / ước tính mỗi tháng và các khoản chưa rõ. Gallery giới hạn ảnh của tin, điều hướng nút hoặc phím mũi tên. Có trạng thái lỗi ảnh. Link quay về giữ bộ lọc và chỉ trỏ lại trang danh sách.
- GĐ3 không thay đổi Supabase online, không deploy.

## Kiểm tra
`corepack pnpm exec supabase db push --local --yes`, `lint`, `test`, `build`, `typecheck`. Docker local: chạy `supabase/tests/room-search.sql` bằng psql; dữ liệu thử nằm trong transaction rollback. Ca bao gồm 53 tin mới không khớp trước tin cũ khớp, chữ đ/d, bán kính, sắp xếp, phân trang, tin ẩn/chờ/hết hạn và sửa tiện nghi. Playwright `room-search.spec.ts` kiểm tra hành trình khách bằng phiên thật local và giả phản hồi ảnh để xác minh giao diện gallery. Ca này không chứng minh upload Storage thật.
