# Lab 10.3 — Phòng chống SQL Injection bằng Parameterized Query

## Mục tiêu
So sánh trực tiếp hàm đăng nhập cộng chuỗi (bị bypass bởi `' OR '1'='1' --`) và hàm dùng Parameterized Query (`$1, $2`) trên một Fake DB trong RAM để chứng minh tấn công bị chặn tuyệt đối.

## Cách chạy kiểm thử
```powershell
node solution/verify.mjs
```
