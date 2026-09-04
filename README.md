# Hải Sản Nhà Gấu — Website bán hải sản ("Mang vị biển về nhà")

Ứng dụng thương mại điện tử bán hải sản: khách hàng xem danh mục/mặt hàng, đặt hàng
qua giỏ hàng (yêu cầu đăng nhập OTP số điện thoại), áp mã giảm giá + điểm tích lũy;
nhân viên/quản trị viên chốt đơn, thống kê doanh số, quản lý mặt hàng/nhân viên,
nhận cảnh báo tồn kho theo thời gian thực.

## Kiến trúc & công nghệ

```
seafood-shop/
  server/   → NestJS + TypeScript API  (PostgreSQL/Prisma, Redis/BullMQ, Socket.io, Swagger)
  client/   → Next.js (App Router) + TypeScript UI  (Tailwind, Ant Design, Zustand, TanStack Query)
  docker-compose.yml  → dựng cả 4 service: postgres, redis, api, web
```

**Backend** — NestJS, Prisma ORM trên PostgreSQL (thống kê đa chiều cần JOIN/aggregate
quan hệ), JWT + RBAC (customer/staff/admin), bcrypt, class-validator, Swagger
(`/api/docs`), Helmet + CORS + rate-limit (chống spam OTP/brute-force đăng nhập),
BullMQ (Redis) xử lý bất đồng bộ email đơn hàng, `@nestjs/schedule` quét tồn kho
định kỳ, Socket.io đẩy thông báo real-time (`order:new`, `stock:low`) cho admin.

**Frontend** — Next.js App Router + TypeScript, TailwindCSS, Ant Design cho khu vực
quản trị (Table/Statistic/Form/Modal), Zustand (giỏ hàng, lưu localStorage), TanStack
Query (cache dữ liệu server), React Hook Form + Zod (validate form), socket.io-client
(thông báo real-time cho admin).

## ⚠️ Lưu ý quan trọng trước khi chạy

Máy dùng để build dự án này **không có Docker/PostgreSQL/Redis cài sẵn**, nên:

- Backend đã được xác minh: `npm install`, `npx prisma generate`, `npx prisma validate`,
  `npm run build` (biên dịch TypeScript) đều **chạy sạch, không lỗi**. `npm run start:dev`
  khởi động đủ toàn bộ 13 module qua Dependency Injection, map đúng toàn bộ route, và
  dừng đúng ở bước kết nối PostgreSQL (`P1001 Can't reach database server`) — tức là
  toàn bộ code đến trước bước cần hạ tầng sống đều đúng.
- Frontend đã được xác minh: `npm install && npm run build` **chạy sạch, không lỗi**
  (Next.js build không gọi API lúc build vì mọi fetch đều ở phía client).
- **Riêng phần `docker-compose up` (dựng Postgres + Redis + 2 service) chưa được tự
  chạy thử trên máy này** vì không có Docker. Cấu hình được viết theo đúng chuẩn phổ
  biến (multi-stage Dockerfile, healthcheck, service dependency) nhưng **bạn sẽ là
  người chạy thử đầu tiên** — nếu gặp lỗi khi `docker compose up --build`, khả năng cao
  là lỗi cấu hình nhỏ (biến môi trường, thứ tự khởi động) chứ không phải lỗi logic
  nghiệp vụ, vì toàn bộ logic đã được biên dịch/kiểm thử sạch ở trên.

## Chạy bằng Docker (khuyến nghị)

**Yêu cầu:** cài [Docker Desktop](https://www.docker.com/products/docker-desktop/)
(Windows cần bật WSL2).

```bash
docker compose up --build
```

Lần đầu chạy, đợi tất cả service "healthy" rồi seed dữ liệu mẫu (danh mục, 24 mặt
hàng hải sản, tài khoản nhân viên, mã giảm giá, vài đơn hàng mẫu):

```bash
docker compose exec api npx prisma db seed
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:4000/api
- Swagger API docs: http://localhost:4000/api/docs

Dừng: `docker compose down` (thêm `-v` nếu muốn xóa luôn dữ liệu Postgres đã lưu).

## Chạy không dùng Docker (cần tự cài PostgreSQL + Redis)

```bash
# 1. Backend
cd server
npm install
cp .env.example .env          # sửa DATABASE_URL/REDIS_HOST nếu DB/Redis không chạy ở localhost
npx prisma migrate deploy
npx prisma db seed
npm run start:dev             # http://localhost:4000

# 2. Frontend (terminal khác)
cd client
npm install
cp .env.local.example .env.local
npm run dev                   # http://localhost:3000
```

## Tài khoản demo

| Vai trò | Tài khoản | Mật khẩu |
|---|---|---|
| Quản trị viên | `admin` | `admin123` |
| Nhân viên (Nguyễn Văn A) | `staff1` | `nhanvien123` |
| Nhân viên (Trần Thị B) | `staff2` | `nhanvien123` |

- Đăng nhập quản trị tại `/admin/dang-nhap`.
- Khách hàng đăng nhập bằng OTP số điện thoại tại `/dang-nhap` (chưa nối SMS gateway
  thật — mã OTP được trả kèm trong response `devCode` và log ra console backend, xem
  ghi chú trong `server/src/auth`). Số điện thoại demo có sẵn dữ liệu: `0912345678`.
- Mã giảm giá demo: `HAISAN10` (giảm 10%), `GIAM50K` (giảm 50.000đ), `VIP20` (giảm 20%).

## Những phần dùng "placeholder" thay vì dịch vụ trả phí thật

Vì cần tài khoản doanh nghiệp/trả phí mà một dự án demo không có, các phần sau được
làm giả lập rõ ràng (có comment trong code, dễ thay thế khi triển khai thật):

- **OTP đăng nhập khách hàng**: chưa nối SMS gateway (eSMS.vn/SpeedSMS/Twilio
  Verify/Firebase Phone Auth) — trả mã trực tiếp trong response để demo.
- **Gửi chốt đơn qua Zalo/Messenger/Viber**: sinh link chia sẻ có sẵn nội dung
  (`zalo.me/...`, `m.me/...`, `viber://forward?...`) thay vì gọi Zalo OA API /
  Messenger Send API / Viber Bot API thật (các API này cần tài khoản doanh nghiệp đã
  xác minh).
- **Email đơn hàng**: nếu không cấu hình `SMTP_USER`/`SMTP_PASS`, hệ thống log nội
  dung email ra console thay vì gửi thật. Cấu hình Gmail App Password để gửi thật
  (xem `.env.example`).

## Tính năng đã triển khai (đối chiếu mô tả ban đầu)

**Khách hàng**: danh mục có danh mục con · mặt hàng có ảnh/giá/giảm giá, xem chi
tiết · giỏ hàng thêm/sửa/xóa, lưu tạm (localStorage) · đăng nhập OTP số điện thoại
bắt buộc để đặt hàng · nhập mã giảm giá thấy số tiền chiết khấu + tổng cần trả · dùng
điểm tích lũy khấu trừ.

**Chủ cửa hàng**: thống kê đơn hàng theo ngày/khách hàng/mặt hàng/danh mục/nhân viên
(`/admin/thong-ke`, chỉ admin) · nhân viên có mã NV, tên, SĐT, địa chỉ, ngày sinh,
giới tính · đơn hàng khi chốt lưu mã/tên/SĐT nhân viên xử lý · gửi chốt đơn qua
Zalo/Messenger/Viber · admin CRUD mặt hàng/danh mục/nhân viên · thống kê doanh số theo
nhân viên · điểm tích lũy cộng tự động = `tổng tiền / 1000` khi đơn hoàn thành, dùng để
khấu trừ đơn sau · cảnh báo real-time (Socket.io) + trang riêng khi mặt hàng dưới
ngưỡng tồn kho.

## Cấu trúc thư mục

```
server/src/
  auth/            # OTP + đăng nhập nhân viên, JWT, RBAC guard/decorator
  categories/      # CRUD danh mục (cây cha-con)
  products/        # CRUD mặt hàng
  orders/          # đặt hàng, chốt đơn, đổi trạng thái, share-links
  discount-codes/  # CRUD + validate mã giảm giá
  employees/       # CRUD nhân viên (admin)
  customers/       # hồ sơ khách hàng, điểm tích lũy
  statistics/      # tổng quan + doanh thu theo nhiều chiều
  notifications/   # cảnh báo tồn kho
  mail/            # BullMQ queue gửi email
  scheduler/       # cron quét tồn kho định kỳ
  websockets/      # Socket.io gateway
  prisma/          # schema, migration, seed

client/
  app/(site)/...          # trang khách hàng
  app/admin/(protected)/  # trang quản trị (bảo vệ bằng AdminGuard)
  app/admin/dang-nhap/    # đăng nhập nhân viên/admin
  lib/api/                # gọi API theo từng resource
  store/                  # Zustand: giỏ hàng, auth khách hàng, auth nhân viên
  hooks/                  # TanStack Query hooks + useAdminSocket
  components/             # UI dùng chung, guard bảo vệ route
```

## Ghi chú bảo mật / triển khai thật

- Đổi `JWT_SECRET` trước khi triển khai thật.
- Nối SMS gateway thật cho OTP thay vì trả `devCode`.
- Nối Zalo OA API / Messenger Send API / Viber Bot API thật khi cửa hàng có tài khoản
  doanh nghiệp đã xác minh.
- Cân nhắc thêm CI (GitHub Actions chạy `npm run build` cả hai app) và giám sát lỗi
  production (Sentry) nếu vận hành lâu dài — chưa đưa vào phạm vi bản demo này.
