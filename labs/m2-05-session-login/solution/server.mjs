import http from 'node:http';
import crypto from 'node:crypto';

export function createSessionServer() {
  const sessions = new Map();

  return http.createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/login') {
      const sid = crypto.randomBytes(16).toString('hex');
      sessions.set(sid, { user: 'Nguyen Van An', role: 'customer' });
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Set-Cookie': `sid=${sid}; HttpOnly; SameSite=Lax; Path=/`,
      });
      res.end(JSON.stringify({ ok: true, message: 'Dang nhap thanh cong' }));
      return;
    }

    if (req.method === 'GET' && req.url === '/me') {
      const cookieHeader = req.headers.cookie ?? '';
      const match = cookieHeader.match(/sid=([a-f0-9]+)/);
      const user = match ? sessions.get(match[1]) : undefined;
      if (!user) {
        res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Unauthorized' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ authenticated: true, ...user }));
      return;
    }

    res.writeHead(404);
    res.end();
  });
}
