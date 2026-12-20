# Lab 2.5 — Đăng nhập bằng Cookie + Session (`HttpOnly; SameSite=Lax`)

## Mục tiêu
- Cấp phát Session ID ngẫu nhiên bằng `crypto.randomBytes(16)`.
- Thiết lập header `Set-Cookie` an toàn và đọc lại `req.headers.cookie` ở các request tiếp theo.

## Cách chạy kiểm tra tự động
```powershell
node solution/verify.mjs
```
