// TODO: Lưu kết quả theo header Idempotency-Key để tránh trừ tiền lặp (xem ../solution/index.mjs)
import http from 'node:http';

export function createPaymentServer() {
  return http.createServer((_req, res) => {
    res.writeHead(501);
    res.end('TODO');
  });
}
