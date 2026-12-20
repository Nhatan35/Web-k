// TODO: Trả header Content-Type: text/event-stream và bắn từng sự kiện `id: ...\ndata: ...\n\n`
// Đối chiếu đáp án tại ../solution/index.mjs
import http from 'node:http';

export function createSseServer() {
  return http.createServer((_req, res) => {
    res.writeHead(501);
    res.end('TODO: implement SSE streaming');
  });
}
