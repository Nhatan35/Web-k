# Lab 3.1 — Phát hiện tài nguyên Render-Blocking

## Mục tiêu
Viết hàm `analyze(html)` phân tích một chuỗi HTML và báo cáo:
- `<script src>` chặn parser (không có `async`/`defer`/`type="module"`),
- `<link rel="stylesheet">` chặn render (không phải `media="print"`),
- số script inline, và danh sách tài nguyên không chặn.

## Các bước
1. Mở `start/index.mjs`, đọc các TODO.
2. Dùng `String.prototype.matchAll` với regex để lấy thuộc tính của từng thẻ `<script>` và `<link>`.
3. Phân loại theo quy tắc trong TODO và trả về object báo cáo.
4. Chạy kiểm chứng với bản mẫu để so sánh.

## Cách chạy trên Windows PowerShell
```powershell
node solution/verify.mjs
```

## Kết quả mong đợi
```
PASS: Lab m3-01-render-blocking verified!
```
