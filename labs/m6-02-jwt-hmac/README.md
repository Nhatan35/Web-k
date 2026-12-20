# Lab 6.2 — JWT HS256 Sign & Tamper Detection

## Mục tiêu
Dùng `node:crypto` (không cần cài thư viện ngoài) để tự tay ký JWT bằng thuật toán `HMAC-SHA256`, xác minh chữ ký chuẩn và kiểm chứng việc sửa `role: "admin"` sẽ bị từ chối ngay lập tức.

## Cách kiểm thử
```powershell
node solution/verify.mjs
```
