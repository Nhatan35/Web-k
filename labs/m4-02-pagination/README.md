# Lab 4.2 — Cursor Pagination API

## Mục tiêu
Xây `GET /items?limit=10&cursor=...` phân trang bằng **cursor** (không dùng offset): mỗi trang trả `items` và `nextCursor`; trang cuối có `nextCursor: null`; cursor sai trả `400`.

## Các bước
1. Mở `start/index.mjs`.
2. TODO 1–2: mã hóa/giải mã cursor (base64url của JSON `{ id }`).
3. TODO 3: hàm `page` lấy `limit + 1` phần tử để biết còn trang sau.
4. TODO 4: nối vào HTTP server.
5. Chạy kiểm chứng: duyệt hết 25 item qua 3 trang, không trùng, không sót.

## Cách chạy trên Windows PowerShell
```powershell
node solution/verify.mjs
```

## Kết quả mong đợi
```
PASS: Lab m4-02-pagination verified!
```
