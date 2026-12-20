import http from 'node:http';

export function createRateLimitedServer(capacity = 3) {
  const buckets = new Map();
  return http.createServer((req, res) => {
    const ip = req.socket.remoteAddress || 'unknown';
    const current = buckets.get(ip) ?? capacity;
    if (current <= 0) {
      res.writeHead(429, {
        'Content-Type': 'application/json; charset=utf-8',
        'Retry-After': '2',
      });
      res.end(JSON.stringify({ error: 'Too Many Requests', retryAfterSeconds: 2 }));
      return;
    }
    buckets.set(ip, current - 1);
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'X-RateLimit-Remaining': String(current - 1),
    });
    res.end(JSON.stringify({ ok: true, remaining: current - 1 }));
  });
}
