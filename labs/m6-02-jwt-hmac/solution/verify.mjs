import assert from 'node:assert/strict';
import { signJwt, verifyJwt } from './index.mjs';

const SECRET = 'super-secret-lab-key-2026';
const token = signJwt({ sub: 'u_42', role: 'user', exp: Math.floor(Date.now() / 1000) + 600 }, SECRET);

// 1. Valid token passes
const ok = verifyJwt(token, SECRET);
assert.equal(ok.valid, true);
assert.equal(ok.payload.role, 'user');

// 2. Tamper payload to role: admin without knowing SECRET
const [h, , s] = token.split('.');
const tamperedPayload = Buffer.from(JSON.stringify({ sub: 'u_42', role: 'admin' })).toString('base64url');
const bad = verifyJwt(`${h}.${tamperedPayload}.${s}`, SECRET);
assert.equal(bad.valid, false);

console.log('PASS: Lab m6-02-jwt-hmac verified!');
