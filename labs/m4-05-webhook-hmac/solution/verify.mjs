import assert from 'node:assert/strict';
import { sign, verifyWebhook } from './index.mjs';

const secret = 'whsec_test';
const body = JSON.stringify({ event: 'payment.succeeded', id: 'evt_1' });
const now = 1_700_000_000;
const header = sign(secret, now, body);

assert.deepEqual(verifyWebhook({ secret, header, body, now }), { ok: true });
assert.equal(verifyWebhook({ secret, header, body: body + ' ', now }).reason, 'bad-signature');
assert.equal(verifyWebhook({ secret: 'wrong', header, body, now }).reason, 'bad-signature');
assert.equal(verifyWebhook({ secret, header, body, now: now + 301 }).reason, 'stale');
assert.deepEqual(verifyWebhook({ secret, header, body, now: now + 299 }), { ok: true });
assert.equal(verifyWebhook({ secret, header: 'garbage', body, now }).reason, 'malformed');
assert.equal(verifyWebhook({ secret, header: 't=1,v1=zz', body, now: 1 }).reason, 'bad-signature');

console.log('PASS: Lab m4-05-webhook-hmac verified!');
