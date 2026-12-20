# Lab 9.3 — Token Bucket Rate Limiter (HTTP 429)

## Mục tiêu
Xây dựng HTTP Server giới hạn tối đa 3 request liên tiếp trên mỗi IP bằng thuật toán Token Bucket, request thứ 4 trả `429 Too Many Requests` kèm header `Retry-After`.

## Cách kiểm thử
```powershell
node solution/verify.mjs
```
