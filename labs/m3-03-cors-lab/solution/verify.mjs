import assert from 'node:assert/strict';
import { createCorsServer } from './index.mjs';

const srv = createCorsServer();
await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
const { port } = srv.address();
const base = `http://127.0.0.1:${port}`;

try {
  // 1. Preflight OPTIONS from allowed origin
  const pre = await fetch(`${base}/orders`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'http://localhost:5173',
      'Access-Control-Request-Method': 'DELETE',
    },
  });
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  assert.equal(pre.headers.get('access-control-allow-credentials'), 'true');

  // 2. Request from unknown origin must NOT receive ACAO header
  const bad = await fetch(`${base}/orders`, {
    headers: { Origin: 'https://evil.example' },
  });
  assert.equal(bad.headers.get('access-control-allow-origin'), null);

  console.log('PASS: Lab m3-03-cors-lab verified!');
} finally {
  srv.close();
}
