# TrọTDMU

Nền tảng tìm phòng cho sinh viên Đại học Thủ Dầu Một. Trang chủ và danh sách giới thiệu mở cho khách. Đăng ký qua email tạo hồ sơ sinh viên. Ba trang riêng kiểm tra phiên và vai trò trên server mỗi lần truy cập. Đây là dự án sinh viên độc lập. Hình minh họa trang chủ không phải ảnh phòng cho thuê.

## Xem dự án

[**Ảnh giao diện đầy đủ theo vai trò**](docs/screenshots/README.md) · [Video demo 86 giây](docs/media/TroTDMU-GD5-Demo.mp4) · [Nghiệm thu và phát hành](docs/gd5-release.md)

| Sinh viên | Chủ trọ | Quản trị |
| --- | --- | --- |
| [![Góc sinh viên](docs/screenshots/student-home.webp)](docs/screenshots/student-home.webp) | [![Khu chủ trọ](docs/screenshots/landlord-home.webp)](docs/screenshots/landlord-home.webp) | [![Khu quản trị](docs/screenshots/admin-moderation.webp)](docs/screenshots/admin-moderation.webp) |

- **Khách:** tìm phòng theo giá, khu vực, tiện nghi và khoảng cách xấp xỉ.
- **Sinh viên:** lưu phòng, báo cáo tin, xem hợp đồng, tiền điện nước và hóa đơn.
- **Chủ trọ:** đăng/sửa tin, cập nhật tình trạng và quản lý liên hệ riêng.
- **Quản trị:** kiểm duyệt tin, xử lý báo cáo và quản lý hồ sơ người thuê.

Ảnh và video dùng dữ liệu mẫu, không phải tin chào thuê.

## Chạy trên Windows / PowerShell

Dùng Node.js 24 LTS (đã chạy với 24.21.0), pnpm 10.34.9 qua Corepack, Next.js 16.5.0. Docker Desktop với Linux engine dùng cho Supabase local. Các phiên bản gói và CLI được ghim trong package.json và pnpm-lock.yaml.

```powershell
cd D:\TroTDMU
corepack.cmd pnpm install --frozen-lockfile
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Chỉ sao chép mẫu khi chưa có `.env.local`. Nếu máy đã có pnpm đúng phiên bản, có thể thay `corepack.cmd pnpm` bằng `pnpm` trong các lệnh bên dưới. Khi chưa cấu hình Supabase, vẫn có thể chạy `pnpm dev` để xem trang chủ và danh sách trống.

### Supabase local

Mở Docker Desktop đã cài và chờ Linux engine sẵn sàng. Tại gốc dự án, chạy lần lượt các lệnh sau. Stack dùng project ID `trotdmu-gd1`. Các cổng 54320–54322 và 54324 cần sẵn sàng. Giữ stack và hộp thư thử nghiệm trên máy phát triển riêng.

```powershell
corepack.cmd pnpm exec supabase start -x imgproxy,studio,logflare,vector,realtime,edge-runtime,postgres-meta,supavisor
node scripts/local-env.mjs
corepack.cmd pnpm db:migrate
corepack.cmd pnpm db:seed
corepack.cmd pnpm dev
```

Mở [ứng dụng local](http://127.0.0.1:3000). API Supabase ở cổng 54321, PostgreSQL ở 54322 và [hộp thư Mailpit](http://127.0.0.1:54324) nhận email xác nhận. Dùng cùng một hostname và trình duyệt từ đăng ký đến khi nhấn liên kết. CLI khởi tạo database mới từ thư mục migrations. Sau đó `db:migrate` dùng lịch sử migration của Supabase CLI để áp dụng phần còn thiếu. Chạy lại lệnh này khi thêm migration. Dừng riêng stack của dự án bằng `corepack.cmd pnpm exec supabase stop`.

Script `local-env.mjs` điền URL loopback, publishable key và SITE_URL vào file mẫu. Ứng dụng chỉ cần ba giá trị này. CLI có thể in khóa local khi hiển thị trạng thái; giữ đầu ra đó trên máy cá nhân. Seed dùng Auth Admin API để tạo bốn danh tính giả, đặt mật khẩu ngẫu nhiên riêng từng máy và lưu trong `.local/fixture-trotdmu-gd1.json`. Chỉ dùng file đã được Git bỏ qua này để đăng nhập thủ công. Các tên `student`, `landlordA`, `landlordB`, `admin` trỏ đến bốn tài khoản riêng. Seed có thể chạy lại với cùng file fixture.

### Project dev/test biệt lập

Dùng nhánh này khi chủ dự án đã cấp riêng một project thử có quyền quản trị. Xác nhận đúng project ref trước khi liên kết CLI. Bản hosted dùng Site URL HTTPS chính thức của staging và callback cùng origin. Phước cấu hình Confirm Email, tên miền gửi, Custom SMTP và mẫu thư trong Dashboard theo [hướng dẫn gửi email](docs/email-setup.md).

1. Đặt `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` của project test và `SITE_URL` là origin HTTPS chính thức vào môi trường chạy staging. Dùng workspace local + Mailpit riêng khi thử trên loopback.
2. Đăng nhập CLI và chạy `corepack.cmd pnpm exec supabase link --project-ref <ref-dev-test>`.
3. Trong `.env.test.local`, đặt `TRO_TEST_PROJECT_REF`, `TRO_TEST_DATABASE_URL` (direct hoặc session pooler), `TRO_TEST_SECRET_KEY` (secret/service-role của môi trường thử) và `SUPABASE_DB_PASSWORD` nếu CLI cần. Chỉ script quản trị và kiểm thử đọc file này.
4. Để kiểm thử schema trên project dev/test biệt lập, dùng cấu hình API đúng ref trong workspace riêng rồi chạy `db:migrate` và `db:seed`. Script đối chiếu project ref giữa API, DB và CLI trước khi thao tác. File fixture riêng có tên theo ref. Khi chạy các ca Playwright dùng fixture này, đặt thêm `$env:TRO_TEST_PROJECT_REF` trong PowerShell. Nghiệm thu email online dùng tài khoản đăng ký mới tại staging và hộp thư test do Phước chỉ định. Bộ Mailpit E2E chạy trên local.

### Kiểm thử lại

```powershell
corepack.cmd pnpm lint
corepack.cmd pnpm typecheck
corepack.cmd pnpm test
corepack.cmd pnpm test:db
corepack.cmd pnpm build
corepack.cmd pnpm test:e2e
```

Test DB cần stack đã migrate/seed. Các assertion quyền sử dụng PostgREST với publishable key và phiên thật của từng người dùng. Kết nối DB cấp quyền cao chỉ phục vụ chuẩn bị và dọn dữ liệu test. Playwright chạy Edge trên Windows, tái sử dụng server cổng 3000 hoặc tự mở bản build. Có thể đặt `$env:PLAYWRIGHT_CHANNEL='chrome'` nếu dùng Chrome. Bộ E2E tạo một tài khoản sinh viên mới khi kiểm tra email. Để chạy riêng các ca công khai và chuyển hướng khách, dùng `corepack.cmd pnpm test:e2e --grep "trang chủ|khách"`.

## Schema và quyền

| Đường dữ liệu | Quyền |
| --- | --- |
| `profiles` | Trigger Auth cấp student, bỏ qua role trong metadata. Phiên người dùng chỉ đọc hồ sơ mình, sửa display_name. |
| `campuses` | Khách đọc mã, tên và tọa độ. Cơ sở seed có nhãn và tọa độ giả lập. |
| `listings` | Chủ trọ đọc/sửa tin mình, admin đọc để duyệt. DB sinh owner từ phiên, ép pending khi tạo và khi sửa nội dung đã duyệt. Tọa độ tin được làm tròn đến 0,01 độ. |
| `public_listings` | View chỉ đọc, chiếu danh sách cột cố định cho khách lẫn người đăng nhập. Chỉ trả approved còn hạn. Trạng thái thuê là trường riêng. |
| `moderate_listing`, `moderation_events` | RPC kiểm tra admin, khóa hàng, kiểm tra chuyển trạng thái, ghi quyết định và lý do trong cùng giao dịch. Admin đọc được nhật ký. |

Migration SQL là nguồn schema duy nhất. PostGIS, unaccent, pg_trgm nằm trong schema extensions. Tuyến nghiệp vụ xác minh người dùng qua Supabase Auth rồi đọc DB theo phiên. Proxy làm mới cookie. Trang riêng đọc động. Danh sách giao diện GĐ1 là trạng thái trống có chủ đích.

Xem [bằng chứng nghiệm thu và ranh giới GĐ2](docs/progress.md).

## GĐ2 · Đăng và duyệt tin

- Trên máy đã dùng GĐ1, dừng riêng stack TroTDMU bằng corepack pnpm exec supabase stop --project-id trotdmu-gd1 (giữ volume). Chạy lại lệnh start ở trên để bật Storage rồi chạy corepack pnpm db:migrate và corepack pnpm db:seed.
- Sau khi có .env.local từ hướng dẫn trên, chạy node scripts/local-photo-env.mjs để thêm khóa Storage server-only dành cho stack local. Restart Next nếu đã chạy. Tùy chọn: chạy node scripts/seed-listing-demo.mjs để thêm phòng minh họa có ảnh. Không dùng script này trên Supabase online, không đưa khóa vào NEXT_PUBLIC_ hay Git.
- Dùng fixture local: chủ trọ vào /chu-tro để gửi tin; quản trị vào /admin để duyệt; cửa sổ không đăng nhập xem /phong-tro. Chỉ dùng ảnh giả lập hoặc ảnh có quyền sử dụng. Tin mẫu luôn cần được đánh dấu.
- Ảnh lưu trong bucket riêng, được chuyển sang WebP và bỏ metadata trước khi lưu. URL ảnh cùng website kiểm tra trạng thái tin ở mỗi yêu cầu, không cấp link ký từ Storage. Đổi nội dung đã duyệt sẽ quay về chờ duyệt; cập nhật tình trạng phòng không đổi trạng thái duyệt.
- Không áp migration GĐ2 lên project Supabase online đã dùng thử email nếu chưa kiểm tra/đồng bộ lịch sử migration GĐ1. Không seed tài khoản mẫu trên đó.
