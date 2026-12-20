import assert from 'node:assert/strict';
import { createBackend, createLoadBalancer } from './index.mjs';

const listen = (s) => new Promise((r) => s.listen(0, '127.0.0.1', r));
const backends = [createBackend('A'), createBackend('B'), createBackend('C')];
await Promise.all(backends.map(listen));
const ports = backends.map((b) => b.address().port);
const lb = createLoadBalancer(ports);
await listen(lb);
const url = `http://127.0.0.1:${lb.address().port}/`;
const hit = async (n) => {
  const out = [];
  for (let i = 0; i < n; i++) {
    const res = await fetch(url);
    out.push(res.status === 200 ? await res.text() : `HTTP ${res.status}`);
  }
  return out;
};

try {
  // 1. Round-robin
  assert.deepEqual(await hit(6), ['backend-A', 'backend-B', 'backend-C', 'backend-A', 'backend-B', 'backend-C']);

  // 2. Backend B hỏng -> health check loại B
  backends[1].setHealthy(false);
  await lb.checkHealth();
  const seen = new Set(await hit(6));
  assert.deepEqual([...seen].sort(), ['backend-A', 'backend-C']);

  // 3. B hồi phục -> quay lại vòng xoay
  backends[1].setHealthy(true);
  await lb.checkHealth();
  assert.ok((await hit(6)).includes('backend-B'));

  // 4. Tất cả hỏng -> 503
  backends.forEach((b) => b.setHealthy(false));
  await lb.checkHealth();
  assert.deepEqual(await hit(1), ['HTTP 503']);

  console.log('PASS: Lab m7-02-load-balancer verified!');
} finally {
  for (const s of [lb, ...backends]) {
    s.close();
    s.closeAllConnections?.();
  }
}
