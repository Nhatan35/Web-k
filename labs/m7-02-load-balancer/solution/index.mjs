import http from 'node:http';

export function createBackend(id) {
  let healthy = true;
  const server = http.createServer((req, res) => {
    if (req.url === '/health') {
      res.writeHead(healthy ? 200 : 503).end(healthy ? 'ok' : 'down');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/plain' }).end(`backend-${id}`);
  });
  server.setHealthy = (v) => { healthy = v; };
  return server;
}

function get(port, path) {
  return new Promise((resolve) => {
    const r = http.get({ host: '127.0.0.1', port, path, agent: false, timeout: 1000 }, (res) => {
      res.resume();
      resolve(res.statusCode);
    });
    r.on('timeout', () => r.destroy());
    r.on('error', () => resolve(0));
  });
}

export function createLoadBalancer(ports) {
  const healthy = new Set(ports);
  let next = 0;

  async function checkHealth() {
    for (const p of ports) {
      if ((await get(p, '/health')) === 200) healthy.add(p);
      else healthy.delete(p);
    }
  }

  function pick() {
    for (let i = 0; i < ports.length; i++) {
      const p = ports[next++ % ports.length];
      if (healthy.has(p)) return p;
    }
    return null;
  }

  const server = http.createServer((req, res) => {
    const target = pick();
    if (target === null) return res.writeHead(503).end('no healthy backend');
    const up = http.request(
      { host: '127.0.0.1', port: target, path: req.url, method: req.method, headers: req.headers, agent: false },
      (r) => {
        res.writeHead(r.statusCode, r.headers);
        r.pipe(res);
      },
    );
    up.on('error', () => {
      healthy.delete(target);
      if (!res.headersSent) res.writeHead(502).end('bad gateway');
    });
    req.pipe(up);
  });
  server.checkHealth = checkHealth;
  return server;
}
