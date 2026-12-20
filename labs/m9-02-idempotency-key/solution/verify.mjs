import assert from 'node:assert/strict';
import { createPaymentServer } from './index.mjs';

const srv = createPaymentServer(2_000_000);
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const { port } = srv.address();
const url = `http://127.0.0.1:${port}/transfer`;

try {
  // Retry 3 times with the exact same Idempotency-Key
  for (let i = 0; i < 3; i++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'tx-991' },
      body: JSON.stringify({ amount: 500_000 }),
    });
    const data = await res.json();
    assert.equal(data.balanceAfter, 1_500_000);
  }
  assert.equal(srv.getBalance(), 1_500_000);
  console.log('PASS: Lab m9-02-idempotency-key verified!');
} finally {
  srv.close();
}
