// TODO: Triển khai Token Bucket Rate Limiter (tối đa capacity request, vượt quá trả 429 + Retry-After)
// Đối chiếu đáp án tại ../solution/index.mjs
import http from 'node:http';

export function createRateLimitedServer(_capacity = 3) {
  return http.createServer((_req, res) => {
    res.writeHead(501);
    res.end('TODO: implement rate limiter');
  });
}
