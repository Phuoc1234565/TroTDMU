# TroTDMU — Kế hoạch tổng thể (bản chốt)
Repo: https://github.com/Phuoc1234565/TroTDMU
Tài liệu này tinh gọn kế hoạch TroTDMU.md ban đầu. Khi làm một giai đoạn, đọc bản này rồi đọc prompt riêng của giai đoạn; không tự triển khai các giai đoạn sau.

## 1. Sản phẩm và phạm vi
Website công khai giúp sinh viên trả lời: “Ngân sách của mình đủ cho phòng nào còn trống, gần cơ sở TDMU mình học và đáng đi xem?” Bản đầu chỉ có một cơ sở. Xác minh tên và tọa độ từ nguồn công khai đáng tin trước khi gắn nhãn dữ liệu thật; seed có thể dùng tọa độ thử và phải ghi rõ.
- Khách không cần tài khoản để xem tin công khai và lọc. Vai trò student có thể lưu tin và báo cáo khi các tính năng đó được mở.
- Landlord chỉ quản lý tin của mình. Đăng ký mặc định là student. Landlord được cấp qua thao tác quản trị tin cậy; không tự chọn role. Admin duyệt tin, ghi lý do từ chối/ẩn và không công khai thông tin nội bộ.
- Không phải website chính thức của trường. Demo dùng dữ liệu giả, không lấy tin/ảnh/số điện thoại người khác và không nhận cọc hay thanh toán.

## 2. Điểm khác biệt để demo
- Hiển thị giá thuê, tiền cọc, khoản thu ban đầu một lần và các khoản định kỳ riêng. Tổng tháng ước tính = tiền thuê + phí định kỳ + điện/nước theo giả định được ghi rõ; nếu thiếu dữ liệu thì ghi “chưa gồm …”, không coi là 0. Tiền cần chuẩn bị lúc vào = tiền cọc + tiền thuê đợt đầu + khoản một lần đã biết, không cộng cọc vào chi phí tháng.
- Tin có tình trạng còn phòng / đã thuê, ngày xác nhận gần nhất và hạn hiển thị. Trạng thái còn phòng tách riêng với trạng thái duyệt.
- Tìm tiếng Việt không dấu (kể cả đ/d), lọc giá thuê, tình trạng, tiện nghi, khu vực, bán kính và sắp xếp. Bán kính mặc định hiểu là khoảng cách đường chim bay, không gọi là đường đi bộ. URL giữ bộ lọc để chia sẻ và dùng nút Back.
- Luồng demo: A gửi tin → khách chưa thấy → admin duyệt → khách tìm được → A sửa nội dung công khai → tin quay lại chờ duyệt, URL cũ không còn trả nội dung công khai.

## 3. Kiến trúc đã chọn
Next.js App Router + TypeScript + Tailwind + shadcn/ui; pnpm; Supabase PostgreSQL/PostGIS, Auth email, Storage. GĐ1 dùng SQL migrations là nguồn sự thật duy nhất và Supabase client theo phiên người dùng; chưa dùng Drizzle, Prisma, NestJS, Redis hoặc dịch vụ trả phí. Bổ sung công cụ chỉ khi có nhu cầu đo được. Tách client browser, client server theo session và môi trường cấp quyền/fixture. Không dùng secret/service-role cho request ứng dụng thông thường. Server Actions xác thực, kiểm quyền tại điểm chạm dữ liệu và validate bằng Zod. Proxy chỉ hỗ trợ phiên/chuyển hướng, không thay thế kiểm quyền.
- app/(public): trang chủ, danh sách, chi tiết và trang khu vực.
- app/(auth): đăng ký/đăng nhập; app/(dashboard): khu hội viên, chủ trọ và admin theo vai trò.
- src/features/{auth,listings,moderation,search}: hành vi theo nghiệp vụ; src/lib/supabase: adapter; src/components/ui: thành phần chung.
- supabase/migrations và supabase/tests: schema/policy và kiểm thử quyền; tests/{unit,e2e}: Vitest/Playwright; docs/progress.md: bằng chứng từng giai đoạn.

## 4. Dữ liệu và quy tắc
- GĐ1: profiles (ID liên kết Auth, tên hiển thị, role do server/DB quản lý), campuses (mã, tên, tọa độ), listings (chủ sở hữu, slug duy nhất, nội dung, giá VND dạng số nguyên, khu vực, vị trí công khai xấp xỉ, tình trạng phòng, lần xác nhận, trạng thái duyệt), moderation_events (lịch sử và lý do riêng). Dùng enum hoặc CHECK; ràng buộc giá, tọa độ; chỉ public các trường chủ đích. Tách riêng liên hệ/địa chỉ chính xác từ GĐ2, không lưu trong cột mà khách đọc được.
- Trạng thái duyệt: pending → approved/rejected; approved → hidden khi admin ẩn; chủ trọ sửa nội dung đã duyệt → pending. Không hợp nhất “đã thuê” với “bị ẩn”. Phê duyệt/từ chối phải thực hiện cùng giao dịch với nhật ký. Tin hết hạn, bị ẩn hoặc chưa duyệt không xuất hiện trong danh sách, chi tiết, metadata và sitemap. Việc đổi trạng thái phải làm mới mọi cache công khai liên quan; ưu tiên đọc động trước khi chứng minh ISR vận hành đúng.
- Quyền tối thiểu tại DB: quyền đọc hàng (RLS) và quyền cột/phép chuyển trạng thái. Người dùng không tự đổi role, chủ tin hay trạng thái duyệt qua bất kỳ đường ghi nào. Admin thao tác qua đường quản trị có kiểm quyền; kiểm thử phiên anon, student, landlord A/B và admin trên DB thử.
- GĐ2: ảnh tải lên bucket riêng, quyền truy cập đi theo tin cha; không cấp URL công khai cho ảnh chờ duyệt. Khi mở quyền liên hệ, trả từ điểm truy cập riêng và giới hạn tần suất; không nhúng số vào HTML, metadata, JSON hay cache công khai.

## 5. Các giai đoạn
| GĐ | Kết quả cần bàn giao |
|---|---|
| 1. Nền tảng an toàn | App chạy local, vỏ giao diện mobile, đăng ký/đăng nhập, vai trò, schema/PostGIS, kiểm thử quyền, hướng dẫn Windows. Không có luồng CRUD hoàn chỉnh. |
| 2. Đăng và duyệt tin | Form đăng/sửa, upload ảnh riêng, duyệt/từ chối/ẩn, trạng thái phòng và trường chi phí. Tin mẫu có nhãn. Chạy ca đăng → duyệt → xem trên trang chi tiết tối giản. |
| 3. Tìm phòng | Danh sách/danh mục, bộ lọc URL, tìm không dấu, PostGIS ST_DWithin, khoảng cách, gallery, bản đồ và tổng chi phí; fallback khi bản đồ lỗi. Kiểm chứng đầy đủ luồng demo và trải nghiệm mobile. |
| 4. Tương tác và vận hành | Yêu thích, báo cáo, xử lý báo cáo thủ công; hiển thị liên hệ có giới hạn; cập nhật tin cũ/hết hạn. Không tự ẩn theo số báo cáo nếu chưa có biện pháp chống báo cáo hàng loạt. |
| 5. Hoàn thiện portfolio | CI, kiểm thử mobile/E2E, SEO, ảnh demo, README và video 1–2 phút. Deploy Vercel + Supabase khi chủ dự án duyệt, phân biệt demo đọc công khai với staging có tài khoản giả. |
| 6+. Mở rộng nếu có nhu cầu | So sánh phòng, thông báo theo bộ lọc; cân nhắc đánh giá, chat và ghép bạn ở chung sau khi giải được bài toán tin thật và tin cũ. |

## 6. Tiêu chuẩn phát hành và tài liệu tham khảo
Trang thật mới đưa vào sitemap; không index vô hạn các tổ hợp lọc, không index demo giả. Kiểm tra tile provider, attribution và giới hạn sử dụng trước khi bật bản đồ công khai. Không thấy dữ liệu riêng trong response/cache; không có credential trong git; không deploy dữ liệu demo chung với dữ liệu thật. Không tuyên bố đã xác minh phòng/chủ trọ nếu chỉ duyệt nội dung.
- [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase quyền theo cột](https://supabase.com/docs/guides/database/postgres/column-level-security)
- [Supabase PostGIS](https://supabase.com/docs/guides/database/extensions/postgis)
- [Google: bộ lọc và lập chỉ mục](https://developers.google.com/crawling/docs/faceted-navigation?hl=en)
- [OpenStreetMap Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/)
