import assert from 'node:assert/strict';
import { createPaginationServer } from './index.mjs';

const srv = createPaginationServer();
await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${srv.address().port}`;

try {
  const seen = [];
  let cursor = null;
  let pages = 0;
  do {
    const url = `${base}/items?limit=10` + (cursor ? `&cursor=${cursor}` : '');
    const body = await (await fetch(url)).json();
    seen.push(...body.items.map((x) => x.id));
    cursor = body.nextCursor;
    pages++;
  } while (cursor);

  assert.equal(pages, 3);
  assert.deepEqual(seen, Array.from({ length: 25 }, (_, i) => i + 1));

  const bad = await fetch(`${base}/items?cursor=@@@`);
  assert.equal(bad.status, 400);
  await bad.text();

  console.log('PASS: Lab m4-02-pagination verified!');
} finally {
  srv.close();
}
