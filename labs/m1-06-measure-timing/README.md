# Lab 1.6 — Đo thời gian từng pha DNS → TCP → TLS → TTFB

## Mục tiêu
- Sử dụng `curl.exe -w` từ Node.js để đo độ trễ thực tế của bất kỳ website nào.

## Cách chạy
```powershell
node solution/measure.mjs https://vnexpress.net
node solution/measure.mjs https://example.com
```
