# GĐ5 · Hoàn thiện và phát hành TrọTDMU

GĐ5 hoàn thiện bản nộp/portfolio; không thêm vai trò, không xử lý thanh toán, không đưa tài khoản thật vào demo. [Ảnh các màn hình](screenshots/README.md) · [Video demo 86 giây](media/TroTDMU-GD5-Demo.mp4).

## Nghiệm thu

- Next.js production build, ESLint, TypeScript và 44 ca Vitest đạt.
- PostgreSQL/PostGIS trên cloud biệt lập: áp dụng toàn bộ migration GĐ1–4; hai bài tích hợp tìm kiếm và tương tác đều qua. Không sửa database online hoặc bật Docker trên máy phát triển.
- Chromium/Playwright: 7 ca qua, gồm GĐ4 ba vai trò, đăng/duyệt/thu hồi tin không ảnh, tìm kiếm/bản đồ, kiểm tra noindex và giao diện 320/390/1280 px. Ba khu có đăng nhập được mở và kiểm tra tràn ngang ở 320 px khi chụp ảnh.
- GitHub Actions cấu hình build/lint/unit và chạy stack Supabase local để thử DB, Storage, Auth/Mailpit và E2E. Kết quả chạy trên GitHub và các luồng SMTP/Storage online là cổng nghiệm thu riêng, không suy từ kết quả PostgreSQL/Chromium trên cloud.

## Chọn môi trường

| Môi trường | Dữ liệu | Truy cập | Index |
| --- | --- | --- | --- |
| Demo portfolio | Chỉ tin và ảnh minh họa đã được phép chia sẻ; không có số thật hoặc dữ liệu người thuê | Công khai đọc; không phát tài khoản quản trị | Tắt |
| Staging đầy đủ | Supabase biệt lập với danh tính giả; không dùng database đang có dữ liệu thật | Giới hạn người được thử; thử email, gửi ảnh, quyền Student/Landlord/Admin | Tắt |
| Vận hành thật | Project Supabase sản xuất đã kiểm tra schema, sao lưu, cache và quyền | Chỉ sau khi chủ dự án duyệt | Chỉ bật sau nghiệm thu |

Không tạo môi trường trả phí hoặc trộn dự án điểm danh với TrọTDMU. [Vercel Hobby](https://vercel.com/docs/plans/hobby) chỉ dành cho mục đích cá nhân/phi thương mại. Không dùng bản Hobby cho hoạt động cho thuê thật nếu không phù hợp điều khoản. Demo đọc công khai cần riêng với staging ghi dữ liệu; không dùng nguyên bản full-stack đang cho đăng ký làm bản demo “chỉ đọc”.

## Trình tự khi được duyệt phát hành

1. Xác nhận dự án Supabase đúng cho từng môi trường, có quyền truy cập và lịch sử migration. Nếu lịch sử không khớp, dừng và so sánh schema; không reset, xóa hay tự sửa lịch sử. Chỉ chạy migration đã duyệt, sau backup và xác minh khôi phục.
2. Dùng Node 24. Install: `corepack pnpm install --frozen-lockfile`. Build: `corepack pnpm build`. Nếu dùng Render cho staging, start: `corepack pnpm exec next start --hostname 0.0.0.0 --port "$PORT"`. Trên Vercel dùng preset Next.js và root repository. Không bật auto-deploy production trước khi có cửa kiểm tra phát hành.
3. Đặt `SITE_URL` bằng origin HTTPS đúng của môi trường. Cấu hình `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` của đúng project. Storage key `TRO_STORAGE_SERVER_KEY` chỉ tồn tại phía server. Không dùng tài khoản dịch vụ trong code client/ảnh demo. Đặt Confirm Email và Custom SMTP, kiểm tra redirect chính xác theo [hướng dẫn email](email-setup.md).
4. Trên staging dùng tài khoản giả: đăng ký và xác nhận email ở một trình duyệt; thử phiên qua reload; chủ trọ đăng ảnh → admin duyệt → khách xem → sửa/ẩn → ảnh không còn truy cập qua app. Thử sinh viên chỉ đọc được hợp đồng/hóa đơn của mình. Kiểm tra header cache của trang riêng và số liên hệ không xuất hiện trước khi người dùng bấm xem. Không công bố URL nếu các kiểm tra này chưa đạt.
5. Giữ `TRO_ENABLE_INDEXING=false` ở demo và staging. Chỉ production dữ liệu thật mới được đặt `true`. Lúc đó `robots.txt` công bố sitemap, chỉ có trang chủ, danh sách gốc và tin thật đã duyệt còn hạn. Trang lọc, đăng nhập, dashboard, tin mẫu và tin không còn công khai vẫn noindex. Không đưa số liên hệ hay dữ liệu riêng vào metadata.
6. Nếu lỗi sau phát hành: chuyển lưu lượng về bản tốt đã xác nhận. Nếu nguyên nhân nằm ở schema, giữ dữ liệu, đánh giá tương thích và dùng kế hoạch migration/khôi phục đã được duyệt; không tự chạy reset database.

## Kịch bản trình bày

1. Khách lọc phòng một tháng dưới mức thuê đã định, mở chi tiết và chỉ ra bảng phân tách tiền tháng / tiền chuẩn bị lúc vào.
2. Sinh viên mở Góc sinh viên, xem phòng đã lưu, hợp đồng, chỉ số điện nước và hóa đơn tổng.
3. Chủ trọ mở form đăng tin, giải thích tin mới phải qua duyệt; quản trị mở hàng chờ kiểm duyệt và báo cáo, sau đó vào quản lý người thuê.
4. Chốt rõ: dữ liệu mẫu, tọa độ xấp xỉ, không thu tiền/cọc; đây là dự án độc lập.
