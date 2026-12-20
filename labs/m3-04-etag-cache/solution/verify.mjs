import assert from 'node:assert/strict';
import { createEtagServer } from './index.mjs';

const srv = createEtagServer();
await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${srv.address().port}`;

try {
  const r1 = await fetch(`${base}/article`);
  assert.equal(r1.status, 200);
  const etag = r1.headers.get('etag');
  assert.ok(etag, 'thiếu ETag');
  await r1.text();

  const r2 = await fetch(`${base}/article`, { headers: { 'If-None-Match': etag } });
  assert.equal(r2.status, 304);
  assert.equal((await r2.text()), '');

  await fetch(`${base}/article`, { method: 'POST' });
  const r3 = await fetch(`${base}/article`, { headers: { 'If-None-Match': etag } });
  assert.equal(r3.status, 200);
  assert.notEqual(r3.headers.get('etag'), etag);
  await r3.text();

  console.log('PASS: Lab m3-04-etag-cache verified!');
} finally {
  srv.close();
}
