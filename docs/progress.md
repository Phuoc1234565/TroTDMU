# GĐ1 · Nền tảng và quyền truy cập

## Đã triển khai

- Next.js App Router, TypeScript strict, Tailwind, Button theo shadcn/ui, font tiếng Việt self-hosted. Trang `/` dẫn đến trạng thái trống ở `/phong-tro`. Minh họa và dữ liệu cơ sở đều là mẫu.
- Supabase Auth email/mật khẩu, xác nhận PKCE qua `/auth/callback`, đăng xuất phiên hiện tại. Các trang `/tai-khoan`, `/chu-tro`, `/admin` đọc người dùng và hồ sơ theo phiên trên server. Các trang riêng đọc động và trả chỉ thị cache riêng tư.
- Migration `20261206000100_foundation.sql` tạo profiles, campuses, listings, moderation_events, view public_listings cùng các extension PostGIS, unaccent và pg_trgm. Thao tác duyệt khóa hàng và ghi quyết định cùng nhật ký trong một giao dịch.
- Fixture test dùng bốn danh tính do Auth cấp, một cơ sở thử và ba tin mẫu. Trang danh sách GĐ1 chủ động hiển thị trạng thái trống. Các khóa quản trị chỉ được dùng bởi công cụ local/dev-test.

## Bằng chứng kiểm thử

Môi trường Windows, Node 24.21.0, pnpm 10.34.9, Next.js 16.5.0, Supabase CLI 2.122.1, PostgreSQL 17 trong Docker, trình duyệt Microsoft Edge. URL local là [127.0.0.1:3000](http://127.0.0.1:3000).

| Lệnh | Kết quả |
| --- | --- |
| `pnpm db:migrate` | CLI áp dụng migration khi tạo stack mới. Chạy lại báo database đã cập nhật. |
| `pnpm db:seed` | Tạo bốn tài khoản, cơ sở và ba tin ở trạng thái pending, approved, rejected. Chạy lại thành công với cùng fixture. |
| `pnpm test` | 18/18 ca Vitest về đích chuyển hướng, quyền vào khu riêng và dữ liệu form. |
| `pnpm test:db` | 9/9 ca với PostgREST, phiên anon và phiên Auth thật của student, landlord A/B, admin. |
| `pnpm test:e2e` | 7/7 ca trên Edge với bản production build. Hai viewport 390 và 1280 px đều không tràn ngang. |
| `pnpm lint` | ESLint hoàn tất với 0 lỗi, 0 cảnh báo. |
| `pnpm typecheck` | Next tạo route types và TypeScript strict hoàn tất. |
| `pnpm build` | Build thành công. Trang chủ và danh sách là trang tĩnh. Auth, callback và ba khu vực riêng là route động. |
| `pnpm dev` | Trang chủ trả HTTP 200 tại 127.0.0.1:3000 và có liên kết tới /phong-tro. |
| `git diff --check` | Workspace ban đầu chỉ có plan, chưa có Git repo. Đã kiểm tra 49 file bằng Git index tạm, bao gồm AGENTS.md do Next.js tạo khi mở dev server. |

DB đã chứng minh whitelist cột công khai, bảo vệ role và owner, giới hạn ghi theo chủ tin, bắt buộc pending khi tạo, yêu cầu lý do khi ẩn/từ chối, loại tin hết hạn, chặn chuyển trạng thái sai và thu hồi nội dung sau khi sửa. Ca rollback cố ý làm bước ghi nhật ký thất bại rồi xác nhận quyết định duyệt cũng được hoàn tác.

Playwright đã kiểm tra CTA đến danh sách trống, chuyển hướng guest khỏi admin, từ chối student vào admin, đăng nhập đúng khu vực chủ trọ/admin, tải lại tài khoản với cache-control no-store, đăng xuất và đăng ký qua hộp thư Mailpit. Lần chạy đầu phát hiện callback đổi hostname từ 127.0.0.1 sang localhost. Callback hiện trả Location tương đối. Ca đăng ký kiểm tra chính xác origin và vai trò student sau khi mở email. Ca reload chờ trang tài khoản hiển thị trước khi tải lại. Lần chạy cuối đạt 7/7 trong 40,3 giây.

Tổng cộng 34 ca tự động đạt trên môi trường local. Quy trình project dev/test từ xa đã được ghi trong README, chưa chạy trên một project hosted.

## Bàn giao sang GĐ2

GĐ2 mới nối form đăng/sửa, màn duyệt, upload ảnh riêng, trường chi phí và trang chi tiết với các quyền DB trên. Khi bổ sung trường được công khai, cập nhật projection, trigger chuyển về pending và kiểm thử tương ứng. Liên hệ và địa chỉ chính xác cần đường truy cập riêng. GĐ1 được triển khai tại workspace local.

## GĐ5 · Hoàn thiện bản portfolio

Xem [bằng chứng nghiệm thu, giới hạn và quy trình phát hành](gd5-release.md) cùng [ảnh giao diện theo vai trò](screenshots/README.md).
