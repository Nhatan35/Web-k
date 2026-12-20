# Lab 7.2 — Load Balancer Round-Robin + Health Check

## Mục tiêu
Viết reverse proxy phân tải **round-robin** qua 3 backend cục bộ, có **health check** (`GET /health`) để loại backend hỏng và đưa lại khi hồi phục; khi không còn backend khỏe trả `503`.

## Các bước
1. Mở `start/index.mjs`.
2. TODO 1: `checkHealth` cập nhật tập backend khỏe.
3. TODO 2: `pick` chọn backend kế tiếp theo vòng xoay, bỏ qua backend hỏng.
4. TODO 3: proxy request bằng `http.request` và `pipe`.
5. Chạy kiểm chứng: 6 request luân phiên A,B,C; tắt B thì chỉ còn A,C; bật lại B; tắt hết thì 503.

## Cách chạy trên Windows PowerShell
```powershell
node solution/verify.mjs
```

## Kết quả mong đợi
```
PASS: Lab m7-02-load-balancer verified!
```
