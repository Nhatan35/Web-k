// TODO: Đặt header CORS cho http://localhost:5173 (KHÔNG dùng * khi bật Credentials) và xử lý OPTIONS -> 204
// Đối chiếu đáp án tại ../solution/index.mjs
import http from 'node:http';

export function createCorsServer() {
  return http.createServer((_req, res) => {
    res.writeHead(501);
    res.end('TODO: implement CORS headers');
  });
}
