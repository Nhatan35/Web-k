import http from 'node:http';
import crypto from 'node:crypto';

// TODO: Tạo Map sessions = new Map()
// POST /login → sinh sid = crypto.randomBytes(16).toString('hex'), lưu sessions.set(sid, { user: 'An' })
// Trả Set-Cookie: sid=...; HttpOnly; SameSite=Lax; Path=/
// GET /me → đọc Cookie, trả 200 { user: 'An' } nếu hợp lệ hoặc 401 nếu chưa đăng nhập
console.log('Hoàn thiện Lab 2.5 với:', typeof http.createServer, typeof crypto.randomBytes);
