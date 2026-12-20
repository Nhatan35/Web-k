# Web Giao Tiếp Như Thế Nào — Khóa học tương tác toàn tập (12 Modules · 69 Bài học)

Khóa học tương tác bằng tiếng Việt giúp bạn hiểu **từ gốc rễ đến thực chiến** cách các website và hệ thống quy mô lớn giao tiếp với nhau — lấy cảm hứng mô phỏng 3D từ *Designed to Scale* kết hợp khung sư phạm 4 lớp & Mentor phản biện.

## Nội dung trọn bộ (69/69 bài đã mở khóa)

- **Module 00–02:** Chuẩn bị công cụ · Nền tảng mạng (IP, NAT, Port, TCP/UDP, DNS) · HTTP/HTTPS/TLS 1.3/HTTP3
- **Module 03–04:** Trình duyệt (Render, Fetch, CORS, Cache, CSR/SSR/SSG, Service Worker) · API (REST, GraphQL, gRPC, Webhooks, Presigned URL)
- **Module 05–06:** Real-time (Polling, SSE, WebSocket, WebRTC) · Xác thực & Phân quyền (Session, JWT, OAuth 2.0/OIDC, Passkey, RBAC)
- **Module 07–08:** Hạ tầng (Reverse Proxy, Load Balancer, CDN, API Gateway, Redis, VPS) · Backend ↔ Backend (Microservices, Message Queue, Pub/Sub, Email, Saga)
- **Module 09–11:** Độ tin cậy (Latency Math, Retry/Idempotency, Rate Limiting, Observability) · Bảo mật OWASP (XSS, CSRF, SQLi, Security Headers) · Case Study (Zalo, VNPay/MoMo, Grab, YouTube)
- **Trang phụ trợ:** 23 Mô phỏng tương tác · Terminal Lab mô phỏng trên web · Luyện tập 3D & Ôn câu sai · Kiến trúc mở rộng `100 → 10M users` + 4 Capstone Projects · Cheatsheet toàn khóa · 75+ Thuật ngữ

## Cấu trúc thư mục

- `app/` — Website học tương tác (React 19 + Vite 6 + TypeScript + Tailwind CSS 4 + Vitest — 95 bài test tự động).
- `labs/` — 21 bộ bài tập thực hành chạy trực tiếp bằng Node.js phủ từ Module 0 đến Module 10 (`m0-03` → `m10-03`).
- `mo-terminal-lab.bat` — Bấm đúp để mở ngay PowerShell tại thư mục `labs/`.

## Cách chạy website học

```powershell
cd app
npm install
npm run dev
```

## Các lệnh kiểm định chất lượng trong `app/`

- `npm run typecheck` — Kiểm tra kiểu TypeScript toàn bộ ứng dụng & 69 bài học.
- `npm run validate` — Kiểm tra toàn vẹn dữ liệu 69/69 bài học (node IDs, packets, 6 phần, ≥ 5 câu quiz).
- `npm run test` — Chạy unit test (Vitest) cho store, quiz, terminal và các simulator.
- `npm run build` — Build bản production (tự tách 69 chunk bài học lazy-load).
