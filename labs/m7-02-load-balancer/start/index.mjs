import http from 'node:http';

export function createBackend(id) {
  let healthy = true;
  const server = http.createServer((req, res) => {
    if (req.url === '/health') return res.writeHead(healthy ? 200 : 503).end();
    res.writeHead(200).end(`backend-${id}`);
  });
  server.setHealthy = (v) => { healthy = v; };
  return server;
}

export function createLoadBalancer(ports) {
  const healthy = new Set(ports);
  let next = 0;

  async function checkHealth() {
    // TODO 1: với mỗi port gọi GET /health; 200 -> healthy.add(port), ngược lại healthy.delete(port)
  }

  function pick() {
    // TODO 2: round-robin: duyệt ports từ con trỏ next, bỏ qua port không healthy; không còn -> null
    return null;
  }

  const server = http.createServer((req, res) => {
    // TODO 3: target = pick(); null -> 503; ngược lại proxy request tới 127.0.0.1:target
    //         (http.request + pipe response); lỗi kết nối -> 502 và loại backend khỏi healthy
    res.writeHead(501).end();
  });
  server.checkHealth = checkHealth;
  return server;
}
