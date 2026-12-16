# TrọTDMU

Website giúp sinh viên Đại học Thủ Dầu Một **tìm phòng còn trống, tính trước tiền thuê và chi phí dọn vào**. Người đang thuê có thể xem hợp đồng, chỉ số điện nước và hóa đơn. Đây là dự án sinh viên độc lập, không phải website chính thức của trường và không nhận thanh toán hay tiền cọc.

[Ảnh giao diện đầy đủ](docs/screenshots/README.md) · [Video demo 5 phút 33 giây](https://pixel-workfolio.vercel.app/du-an/tro-tdmu/) · [Chạy local](docs/local-development.md) · [Quy trình phát hành](docs/gd5-release.md)

## Ảnh giao diện tổng quan

| Trang chủ mới | So sánh phòng và chi phí |
| --- | --- |
| [![Trang chủ TrọTDMU](docs/screenshots/ban-moi/trang-chu.webp)](docs/screenshots/ban-moi/trang-chu.webp) | [![So sánh phòng](docs/screenshots/ban-moi/so-sanh.webp)](docs/screenshots/ban-moi/so-sanh.webp) |
| **Sinh viên: góc cá nhân (bản trước)** | **Chủ trọ: quản lý tin (bản trước)** |
| [![Góc sinh viên](docs/screenshots/student-home.webp)](docs/screenshots/student-home.webp) | [![Danh sách tin của chủ trọ](docs/screenshots/landlord-home.webp)](docs/screenshots/landlord-home.webp) |
| **Quản trị: duyệt tin (bản trước)** | **Giao diện mới trên điện thoại** |
| [![Hàng chờ duyệt](docs/screenshots/admin-moderation.webp)](docs/screenshots/admin-moderation.webp) | [![TrọTDMU trên điện thoại](docs/screenshots/ban-moi/mobile.webp)](docs/screenshots/ban-moi/mobile.webp) |

Ảnh chụp từ web đang chạy với dữ liệu minh họa. [Xem thêm ảnh bản mới và ảnh theo vai trò](docs/screenshots/README.md).

## Video demo

- [Demo chi tiết · 5 phút 33 giây](https://pixel-workfolio.vercel.app/du-an/tro-tdmu/): 22 cảnh, 7 chương; có giọng Việt, phụ đề nhảy từng chữ, tua ±10 giây và chọn 480p/720p. [Tải MP4 720p](docs/media/TroTDMU-Demo-Day-Du-720p.mp4) · [Phụ đề SRT](docs/media/phu-de-chi-tiet.vi.srt) · [Mục lục và ghi chú](docs/media/TroTDMU-Demo-Day-Du.md).
- [Bản demo ngắn 2 phút 12 giây](docs/media/TroTDMU-Demo-Chi-Tiet.mp4).
- [Tóm tắt giao diện mới · 32 giây](docs/media/TroTDMU-Demo-Giao-Dien-Moi.mp4): thao tác thật ở chế độ khách (bật chữ lớn, so sánh phòng, tính tiền ở ghép), có phụ đề tiếng Việt, không có lời dẫn. Không minh họa đăng ký thật.
- [Demo theo vai trò · bản trước](docs/media/TroTDMU-GD5-Demo.mp4): luồng sinh viên, chủ trọ và quản trị với dữ liệu mẫu.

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
