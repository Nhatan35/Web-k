# Lab 5.3 — WebSocket Handshake thủ công (RFC 6455)

## Mục tiêu
Không dùng thư viện: tự tính `Sec-WebSocket-Accept`, trả `101 Switching Protocols` qua sự kiện `upgrade` của `node:http`, giải mã một text frame đã mask từ client và echo lại frame không mask.

## Các bước
1. Mở `start/index.mjs`.
2. TODO 1: `acceptKey` = base64(sha1(key + GUID)). Ví dụ RFC: `dGhlIHNhbXBsZSBub25jZQ==` → `s3pPLMBiTxaQ9kYGzzhZRbK+xOo=`.
3. TODO 2–3: giải mã/mã hóa frame (FIN, opcode, mask, độ dài).
4. TODO 4–5: gửi response 101 và echo.
5. Chạy kiểm chứng (client trong `verify.mjs` tự gửi handshake và frame mask).

## Cách chạy trên Windows PowerShell
```powershell
node solution/verify.mjs
```

## Kết quả mong đợi
```
PASS: Lab m5-03-websocket-handshake verified!
```
