# Lab 3.4 — ETag & Conditional GET (304)

## Mục tiêu
Xây HTTP server có `GET /article` trả kèm `ETag`. Khi client gửi lại `If-None-Match` khớp ETag, server trả `304 Not Modified` không body; khi dữ liệu đổi (`POST /article`) thì trả `200` với ETag mới.

## Các bước
1. Mở `start/index.mjs`.
2. TODO 1: hiện thực `etagOf` bằng `node:crypto` (sha1 của body).
3. TODO 2–3: so sánh `If-None-Match` với ETag hiện tại để chọn 304 hoặc 200.
4. Chạy kiểm chứng.

## Cách chạy trên Windows PowerShell
```powershell
node solution/verify.mjs
```

## Kết quả mong đợi
```
PASS: Lab m3-04-etag-cache verified!
```
