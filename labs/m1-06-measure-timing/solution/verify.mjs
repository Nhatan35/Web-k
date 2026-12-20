import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(__dirname, 'measure.mjs'), 'utf8');
assert.ok(src.includes('time_namelookup'));
assert.ok(src.includes('time_connect'));
assert.ok(src.includes('time_appconnect'));
assert.ok(src.includes('time_starttransfer'));
assert.ok(src.includes('time_total'));

// Also verify local HTTP round-trip timing via Node fetch
const srv = http.createServer((_req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('ok');
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const { port } = srv.address();
try {
  const t0 = performance.now();
  const res = await fetch(`http://127.0.0.1:${port}/`);
  const ms = performance.now() - t0;
  assert.equal(res.status, 200);
  assert.ok(ms >= 0);
  console.log(`PASS: Lab m1-06-measure-timing verified (${ms.toFixed(1)}ms)!`);
} finally {
  srv.close();
}
