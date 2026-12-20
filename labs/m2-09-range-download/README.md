# Lab 2.9 — HTTP Range Request (`206 Partial Content`)

## Mục tiêu
- Xử lý header `Range: bytes=start-end` để trả đúng đoạn dữ liệu kèm `206 Partial Content`, `Content-Range`, và xử lý `416 Range Not Satisfiable`.

## Cách chạy kiểm tra tự động
```powershell
node solution/verify.mjs
```
