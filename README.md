# Face Attendance — Điểm Danh Khuôn Mặt

Ứng dụng web điểm danh học sinh bằng camera máy tính với **Next.js 15 (App Router, TypeScript, Tailwind CSS)**, **Prisma + SQLite / Cloudflare D1**, và **nhận diện khuôn mặt ONNX AI** (UltraFace RFB-320 + MobileFaceNet ArcFace `w600k_mbf` — chạy qua **ONNX Runtime Web WASM** trên Cloudflare Workers Free, hoặc **Rust `face-service`** cục bộ).

## Chức năng chính

- **Đăng ký học sinh (`/register`)**: Chỉ cần nhập **Mã số học sinh** (họ tên tuỳ chọn, không cần mật khẩu) và quét 3 khung hình khuôn mặt qua camera. Chặn trùng mã số và trùng khuôn mặt.
- **Đăng nhập khuôn mặt & Điểm danh (`/`)**: Sau khi đăng xuất, bấm **Đăng nhập khuôn mặt** ở trang chủ để AI nhận diện trong cơ sở dữ liệu và tự động ghi nhận điểm danh cho ngày hôm đó (mỗi học sinh 1 bản ghi/ngày).
- **Trang học sinh (`/dashboard`)**: Xem trạng thái điểm danh hôm nay, lịch sử check-in gần nhất và nút **Đăng xuất**.
- **Trang Admin (`/admin`)**: Đăng nhập bằng tài khoản Admin (mặc định: `admin` / `admin123`), xem lịch điểm danh theo ngày (có mặt / vắng mặt), lượt check-in gần nhất và xóa học sinh khi cần đăng ký lại.

## Deploy lên Cloudflare (Workers Free + Cloudflare D1)

```bash
cd web
# Áp dụng SQL migration sinh từ Prisma lên D1
pnpm exec wrangler d1 migrations apply face-attendance-db --remote

# Đặt bí mật ký session cookie
pnpm exec wrangler secret put SESSION_SECRET

# Build & deploy lên Cloudflare Workers
pnpm cf:build
pnpm cf:deploy
```

## Chạy cục bộ

```bash
pnpm run download-models
pnpm --dir web exec wrangler d1 migrations apply face-attendance-db --local
pnpm --dir web dev
```

Mở trình duyệt tại `http://localhost:3000`.
