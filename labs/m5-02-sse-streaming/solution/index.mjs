import http from 'node:http';

export function createSseServer() {
  return http.createServer((req, res) => {
    if (req.url === '/stream') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      const chunks = ['Xin', ' chào', ' từ', ' SSE!'];
      chunks.forEach((token, idx) => {
        res.write(`id: ${idx + 1}\ndata: ${JSON.stringify({ token })}\n\n`);
      });
      res.end();
      return;
    }
    res.writeHead(404);
    res.end('Not Found');
  });
}
