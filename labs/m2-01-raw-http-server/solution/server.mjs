import http from 'node:http';

export function createRawHttpServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/hello') {
      const payload = JSON.stringify({ message: 'Xin chao HTTP thuan!', accept: req.headers.accept ?? '*/*' });
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(payload),
      });
      res.end(payload);
      return;
    }
    const err = JSON.stringify({ error: 'Not Found', path: url.pathname });
    res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(err);
  });
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const server = createRawHttpServer();
  server.listen(3000, '127.0.0.1', () => {
    console.log('Raw HTTP server running at http://127.0.0.1:3000/hello');
  });
}
