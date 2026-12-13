# TrọTDMU

Website giúp sinh viên Đại học Thủ Dầu Một **tìm phòng còn trống, tính trước tiền thuê và chi phí dọn vào**. Người đang thuê có thể xem hợp đồng, chỉ số điện nước và hóa đơn. Đây là dự án sinh viên độc lập, không phải website chính thức của trường và không nhận thanh toán hay tiền cọc.

[Ảnh giao diện đầy đủ](docs/screenshots/README.md) · [Video demo 86 giây](docs/media/TroTDMU-GD5-Demo.mp4) · [Chạy local](docs/local-development.md) · [Quy trình phát hành](docs/gd5-release.md)

## Ảnh giao diện tổng quan

| Khách: tìm phòng | Sinh viên: góc cá nhân |
| --- | --- |
| [![Trang chủ TrọTDMU](docs/screenshots/guest-home.webp)](docs/screenshots/guest-home.webp) | [![Góc sinh viên TrọTDMU](docs/screenshots/student-home.webp)](docs/screenshots/student-home.webp) |
| **Chủ trọ: quản lý tin** | **Quản trị: duyệt tin** |
| [![Danh sách tin của chủ trọ](docs/screenshots/landlord-home.webp)](docs/screenshots/landlord-home.webp) | [![Hàng chờ duyệt dành cho quản trị](docs/screenshots/admin-moderation.webp)](docs/screenshots/admin-moderation.webp) |

Ảnh chụp từ web đang chạy với dữ liệu minh họa. [Xem đủ 23 ảnh theo vai trò, gồm cả điện thoại](docs/screenshots/README.md).

## Các giai đoạn

| Giai đoạn | Kết quả |
| --- | --- |
| **GĐ1 · Nền tảng** | Đăng nhập, xác nhận email, ba vai trò và chính sách truy cập PostgreSQL. [Tiến độ và kiểm thử](docs/progress.md) |
| **GĐ2 · Đăng tin và thuê phòng** | Chủ trọ gửi tin, quản trị phê duyệt, chi phí và ảnh riêng; sinh viên xem hợp đồng, điện nước và hóa đơn. [Luồng tin](docs/gd2-listings.md) · [Hồ sơ người thuê](docs/tenant-portal.md) |
| **GĐ3 · Tìm phòng** | Tìm tiếng Việt không dấu, lọc theo giá/tiện nghi/bán kính, sơ đồ xấp xỉ và bộ ảnh. [Chi tiết tìm phòng](docs/gd3-search.md) |
| **GĐ4 · Tương tác** | Lưu phòng, báo cáo thủ công, xem liên hệ có giới hạn và xác nhận lại tin hết hạn. [Chi tiết tương tác](docs/gd4-interactions.md) |
| **GĐ5 · Hoàn thiện** | Metadata, sitemap/robots, kiểm thử mobile, GitHub Actions, ảnh và video. Đã kiểm thử bản local trên cloud; chưa phát hành web TrọTDMU online. [Nghiệm thu](docs/gd5-release.md) |

## Công nghệ và công cụ

| Nhóm | Công nghệ |
| --- | --- |
| Ngôn ngữ | TypeScript, SQL |
| Frontend | React, Next.js App Router, Tailwind CSS, Radix Slot, Lucide |
| Backend | Next.js Server Actions và Route Handlers trên Node.js; Zod kiểm tra đầu vào |
| Xác thực và lưu ảnh | Supabase Auth, Supabase Storage riêng, Sharp chuyển ảnh sang WebP và bỏ metadata |
| Database | PostgreSQL trên Supabase; PostGIS cho khoảng cách, unaccent cho tìm không dấu, RLS kiểm quyền theo hàng |
| Phát triển và kiểm thử | Visual Studio Code, Git, pnpm, Supabase CLI, Vitest, Playwright, GitHub Actions; Docker chỉ dùng cho stack local/CI |

## Kiến trúc

```mermaid
flowchart LR
    Guests["Khách · Sinh viên · Chủ trọ · Quản trị"] --> Web["React / Next.js App Router"]
    Web --> Server["Server Components / Actions / Route Handlers"]
    Server --> Auth["Supabase Auth · phiên cookie"]
    Server --> API["Supabase client · theo quyền phiên"]
    API --> DB["PostgreSQL · RLS · PostGIS"]
    Server --> Images["Route ảnh kiểm trạng thái tin"]
    Images --> Storage["Supabase Storage · bucket riêng"]
```

- **Đọc công khai:** khách chỉ thấy tin đã duyệt, còn hạn. Danh sách và tìm kiếm đọc dữ liệu qua view/RPC công khai; bản đồ dùng vị trí làm tròn.
- **Ghi dữ liệu:** Server Actions kiểm tra phiên, dữ liệu form và vai trò. PostgreSQL kiểm tra lại quyền theo hàng; trạng thái duyệt và nhật ký được ghi cùng giao dịch.
- **Dữ liệu riêng:** liên hệ không nằm trong dữ liệu công khai; hợp đồng và hóa đơn chỉ đọc được bởi người thuê tương ứng hoặc quản trị. URL ảnh đi qua app, không phát đường dẫn Storage trực tiếp.
- **Thư mục chính:** `src/app` chứa các khu công khai, xác thực và dashboard; `src/features` chứa nghiệp vụ; `supabase/migrations` là nguồn schema; `tests` chứa unit/E2E.

## Chạy và kiểm thử

Xem [hướng dẫn Windows và Supabase local](docs/local-development.md) để chạy app với tài khoản mẫu. Không đưa file `.env.local` hoặc dữ liệu người thuê thật vào Git.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
```

Xem [kế hoạch tổng thể](TroTDMU-PLAN.md), [kết quả GitHub Actions](https://github.com/Phuoc1234565/TroTDMU/actions/workflows/verify.yml) và [hướng dẫn phát hành](docs/gd5-release.md).
