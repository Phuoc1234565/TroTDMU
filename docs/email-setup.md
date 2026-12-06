# Email xác nhận đăng ký TrọTDMU

## Local

Giữ `SITE_URL=http://127.0.0.1:3000` và `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321`. Supabase local bắt thư bằng [Mailpit](http://127.0.0.1:54324). Màn hình sau đăng ký có liên kết đến Mailpit. Có thể dùng địa chỉ giả dạng `sinhvien@example.test`. Nếu stack đang chạy từ trước khi thêm mẫu thư, dừng riêng stack bằng `pnpm exec supabase stop --project-id trotdmu-gd1`, rồi chạy lại lệnh start trong README để nạp config, giữ volume dữ liệu.

## Các mục Phước nhập trên staging

1. **Chọn đúng project Supabase hosted và origin của website.** Trong Authentication → URL Configuration, đặt **Site URL** bằng origin HTTPS chính thức. Trong **Redirect URLs**, thêm đúng origin đó nối với `/auth/callback`. Ví dụ, nếu website là `https://tro.example.com`, callback là `https://tro.example.com/auth/callback`. Thay cả hai bằng tên thật. Dành allowlist của staging cho URL chính xác, không thêm wildcard hoặc loopback. Trên host ứng dụng, đặt `SITE_URL` trùng Site URL, `NEXT_PUBLIC_SUPABASE_URL` là Project URL HTTPS và `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` là publishable key của cùng project trước khi build. [Supabase Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
2. **Bật xác nhận email.** Trong Authentication → Sign In / Providers, bật đăng ký bằng Email và **Confirm email**. Ở Email Templates → **Confirm signup**, đặt tiêu đề **Xác nhận tài khoản TrọTDMU** và dán toàn bộ [mẫu HTML tiếng Việt](../supabase/templates/confirmation.html). Giữ nguyên `{{ .ConfirmationURL }}` trong nút. Supabase tạo link một lần, kiểm tra link rồi chuyển về callback. Callback dùng PKCE để lập phiên trên trình duyệt đã yêu cầu thư. [Supabase Email Templates](https://supabase.com/docs/guides/auth/auth-email-templates)
3. **Xác minh tên miền gửi.** Dùng nhà cung cấp SMTP hiện có nếu đã có miền xác minh. Nếu dùng Resend, vào **Domains**, thêm tên miền hoặc miền con Phước quản lý. Tại DNS, sao chép đúng loại, tên, giá trị và priority cho các bản ghi nhà cung cấp hiển thị theo vùng đã chọn. Với Resend, kiểm tra DKIM và SPF cho miền gửi, bao gồm MX cho return-path nếu được yêu cầu. Giữ nguyên MX nhận thư hiện có của miền chính. Chọn **Verify** và chờ **Verified**. Kiểm tra chính sách DMARC hiện có với người quản lý DNS. [Resend Verified Domains](https://resend.com/docs/dashboard/domains/introduction)
4. **Nhập Custom SMTP trong Authentication → Emails → SMTP Settings.** Bật Custom SMTP, đặt sender name **TrọTDMU**, sender email là địa chỉ thuộc miền đã xác minh, ví dụ `no-reply@auth.example.com`. Với Resend, điền host `smtp.resend.com`, port `587` (STARTTLS), username `resend`, password là API key có quyền gửi trên miền đó. Với nhà cung cấp khác, dùng đúng host, port, username và SMTP password họ cấp. Nhập mật khẩu trực tiếp vào Dashboard. Ứng dụng chỉ cần publishable key của Supabase. Tắt click tracking cho thư Auth nếu nhà cung cấp có bật. [Resend SMTP](https://resend.com/docs/send-with-smtp) · [Supabase Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
5. **Đặt khoảng gửi lại tối thiểu 60 giây** trong cài đặt email/SMTP và kiểm tra hạn mức gửi theo giờ ở Authentication → Rate Limits. Auth áp dụng giới hạn theo người nhận ngay cả qua một phiên khác. Server Action cũng đặt cookie HttpOnly để chặn yêu cầu lặp từ cùng trình duyệt. Phản hồi sau yêu cầu gửi lại dùng chung cho địa chỉ đã xác nhận, đang chờ hoặc chưa đăng ký. [Supabase Auth Rate Limits](https://supabase.com/docs/guides/auth/rate-limits)

## Nghiệm thu một thư thật

Dùng đúng hộp thư test Phước chỉ định và một đăng ký mới trên staging. Tài khoản local thuộc một Auth project riêng.

1. Đăng ký tại HTTPS chính thức. Kiểm tra màn hình có hướng dẫn Hộp thư đến/Spam và nút **Gửi lại email xác nhận**. Thử đăng nhập trước khi nhấn nút trong thư, xác nhận ứng dụng chưa cấp phiên.
2. Mở đúng hộp thư test, kiểm tra người gửi, tiêu đề và nút **Xác nhận tài khoản**. Mở bằng trình duyệt đã đăng ký. Kiểm tra thanh địa chỉ dừng ở origin HTTPS chính thức, trang tài khoản hiển thị **Sinh viên**. Đăng xuất và đăng nhập lại bằng mật khẩu.
3. Khi cần thư thay thế, chờ nút gửi lại bật và mở thư mới nhất trên trình duyệt đã yêu cầu. Nếu link đã dùng, thử đăng nhập. Nếu hết hạn hoặc thiếu phiên PKCE, chọn **Gửi lại email xác nhận** trên trang đăng nhập.

## Khi thư chưa đến

- Mở **Supabase Dashboard → Logs → Auth** trong đúng project, lọc thời điểm thử và đường dẫn `/signup`, `/resend` hoặc `/verify`. Kiểm tra mã HTTP, lỗi SMTP, giới hạn 429 và thời hạn link. Dùng thời điểm hoặc request ID để đối chiếu.
- Trong **Resend → Emails** hoặc trang delivery events của nhà cung cấp, tìm theo thời điểm và người nhận thử. Kiểm tra accepted/delivered, deferred, bounced hoặc suppressed. Nếu chưa có sự kiện, kiểm tra thông số SMTP, quyền gửi và trạng thái miền. Nếu MX đã nhận, kiểm tra Spam và bộ lọc hộp thư.
- Khi chia sẻ bằng chứng, chỉ ghi thời gian, mã lỗi và trạng thái. Cấu hình proxy/hosting bỏ query string của `/auth/callback` khỏi access log. Không thu body form Auth, cookie, mật khẩu, key hay URL xác nhận vào log hoặc ảnh bàn giao.

## Tệp bàn giao

Kết quả nghiệm thu local: lint, typecheck, build đạt. Vitest đạt 28/28, DB GĐ1 đạt 9/9 và Playwright trên Edge đạt 9/9. Mailpit nhận đúng mẫu tiếng Việt cho cả đăng ký và gửi lại. Auth từ chối đăng nhập trước xác nhận và trả HTTP 429 cho yêu cầu gửi lại tức thì. Sau thời gian chờ, mở thư mới lập được phiên sinh viên. Mở lại liên kết đã dùng hiển thị hướng dẫn và người dùng vẫn đăng nhập được bằng mật khẩu. Giao thư qua SMTP trên staging còn chờ URL HTTPS, thông tin miền gửi/SMTP đã xác minh và hộp thư test được chỉ định.

| Phần | Tệp trong repo |
| --- | --- |
| Chọn origin, đăng ký và gửi lại | `src/features/auth/email.ts`, `src/features/auth/actions.ts`, `src/features/auth/rules.ts` |
| Màn hình chờ và yêu cầu thư mới | `src/features/auth/form.tsx`, `src/features/auth/confirmation.tsx`, `src/app/(auth)/xac-nhan-email/page.tsx` |
| Callback PKCE, chính sách referrer và log dev | `src/app/auth/callback/route.ts`, `next.config.ts` |
| Mẫu thư và cấu hình Auth local | `supabase/templates/confirmation.html`, `supabase/config.toml` |
| Kiểm thử | `tests/unit/confirmation.test.ts`, `tests/e2e/foundation.spec.ts` |
| Hướng dẫn vận hành | `README.md`, `docs/email-setup.md` |


## Bản thử với Supabase online trên máy

Bản thử này không đổi cấu hình Mailpit ở cổng 3000 và không phải bản deploy công khai.

1. Lưu publishable key của đúng project TroTDMU vào tệp Git bỏ qua .env.hosted.local, với tên biến NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.
2. Trong Supabase Auth, bật Confirm Email và cho phép chính xác http://127.0.0.1:3001/auth/callback; Site URL của project thử là http://127.0.0.1:3001. Chạy pnpm dev:hosted, rồi mở http://127.0.0.1:3001/dang-ky.
3. Đăng ký bằng địa chỉ thành viên nhóm Supabase nếu dùng bộ gửi mặc định. Mở thư trong cùng trình duyệt đã đăng ký. Bài thử đã xác minh Gmail nhận thư, tài khoản xác nhận và Supabase ghi nhận đăng nhập vai trò Sinh viên. Chưa thử gửi đến người ngoài nhóm.

Schema GĐ1 trên project thử đã áp dụng bằng công cụ quản lý Supabase, với mã lịch sử 20261206120259 (trotdmu_gd1_foundation), tương ứng SQL của 20261206000100_foundation.sql trong repo. Không chạy lại migration nền trên project này; đối chiếu lịch sử trước khi dùng CLI để đẩy migration tiếp.
