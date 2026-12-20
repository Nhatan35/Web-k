import assert from 'node:assert/strict';
import { createRateLimitedServer } from './index.mjs';

const srv = createRateLimitedServer(3);
await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
const { port } = srv.address();
const url = `http://127.0.0.1:${port}/api/data`;

try {
  for (let i = 1; i <= 3; i++) {
    const r = await fetch(url);
    assert.equal(r.status, 200);
  }
  const blocked = await fetch(url);
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get('retry-after'), '2');
  console.log('PASS: Lab m9-03-rate-limiter verified!');
} finally {
  srv.close();
}
