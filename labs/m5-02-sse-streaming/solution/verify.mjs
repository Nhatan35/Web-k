import assert from 'node:assert/strict';
import { createSseServer } from './index.mjs';

const srv = createSseServer();
await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
const { port } = srv.address();

try {
  const res = await fetch(`http://127.0.0.1:${port}/stream`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') || '', /text\/event-stream/);
  const body = await res.text();
  assert.ok(body.includes('id: 1'));
  assert.ok(body.includes('"token":" SSE!"'));
  console.log('PASS: Lab m5-02-sse-streaming verified!');
} finally {
  srv.close();
}
