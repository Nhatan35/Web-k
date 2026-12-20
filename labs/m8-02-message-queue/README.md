# Lab 8.2 — Message Queue với Retry & Dead-Letter Queue (DLQ)

## Mục tiêu
Xây dựng hàng đợi bộ nhớ (in-memory queue) có cơ chế `enqueue`, `processNext`, đếm số lần retry và tự động đẩy tin nhắn lỗi quá `maxRetries` vào **Dead-Letter Queue (DLQ)** để không làm tắc hệ thống.

## Cách chạy kiểm thử
```powershell
node solution/verify.mjs
```
