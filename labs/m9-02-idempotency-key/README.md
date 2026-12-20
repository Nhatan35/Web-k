# Lab 9.2 — Thanh toán an toàn với Idempotency-Key

## Mục tiêu
Xây dựng API `POST /transfer` đọc header `Idempotency-Key` để đảm bảo dù Client Retry 3–5 lần vì mạng lag, số dư ví cũng chỉ bị trừ **đúng 1 lần duy nhất**.

## Cách chạy kiểm thử
```powershell
node solution/verify.mjs
```
