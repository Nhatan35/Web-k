# Lab 1.3 — Tự viết TCP Server & Client (Port 4000)

## Mục tiêu
- Hiểu cách chương trình lắng nghe trên một cặp `(IP, Port)` bằng module `net` của Node.js.
- Quan sát cổng tạm (ephemeral port) của Client khi kết nối tới Server.

## Cách chạy đáp án
Mở 2 cửa sổ PowerShell:
- Cửa sổ 1: `node solution/server.mjs`
- Cửa sổ 2: `node solution/client.mjs`

Hoặc chạy kiểm tra tự động trong 1 lệnh:
```powershell
node solution/verify.mjs
```
