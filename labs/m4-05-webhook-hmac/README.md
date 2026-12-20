# Lab 4.5 — Webhook HMAC-SHA256 + chống Replay

## Mục tiêu
Xác thực webhook như Stripe/GitHub: ký `timestamp.body` bằng HMAC-SHA256, so sánh an toàn (constant-time) và từ chối request có timestamp quá cũ (replay attack).

## Các bước
1. Mở `start/index.mjs`.
2. TODO 1: hàm `sign` tạo header `t=...,v1=...`.
3. TODO 2–4: `verifyWebhook` kiểm tra định dạng, độ tươi của timestamp (±300 giây), rồi chữ ký bằng `timingSafeEqual`.
4. Chạy kiểm chứng: body bị sửa, sai secret, timestamp cũ đều bị từ chối.

## Cách chạy trên Windows PowerShell
```powershell
node solution/verify.mjs
```

## Kết quả mong đợi
```
PASS: Lab m4-05-webhook-hmac verified!
```
