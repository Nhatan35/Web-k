import assert from 'node:assert/strict';
import http from 'node:http';

const srv = http.createServer((_req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ id: 1, title: 'Hoc fetch & JSON', completed: true }));
});

await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const { port } = srv.address();

try {
  const res = await fetch(`http://127.0.0.1:${port}/todos/1`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.id, 1);
  assert.equal(data.completed, true);
  assert.ok(JSON.stringify(data).includes('"title":"Hoc fetch & JSON"'));
  console.log('PASS: Lab m0-03-js-basics verified!');
} finally {
  srv.close();
}
