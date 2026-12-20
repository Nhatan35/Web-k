import assert from 'node:assert/strict';
import { SimpleQueue } from './index.mjs';

const q = new SimpleQueue(3);
q.enqueue({ id: 'ok-1', poison: false });
q.enqueue({ id: 'bad-1', poison: true });

const handler = async (job) => {
  if (job.poison) throw new Error('Invalid JSON payload');
};

while (q.pending.length > 0) {
  await q.processNext(handler);
}

assert.equal(q.completed.length, 1);
assert.equal(q.completed[0].id, 'ok-1');
assert.equal(q.dlq.length, 1);
assert.equal(q.dlq[0].id, 'bad-1');
assert.equal(q.dlq[0].attempts, 3);
console.log('PASS: Lab m8-02-message-queue verified!');
