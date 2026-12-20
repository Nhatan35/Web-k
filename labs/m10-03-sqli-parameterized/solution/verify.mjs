import assert from 'node:assert/strict';
import { FAKE_USERS, loginParameterized, loginUnsafe } from './index.mjs';

const attackEmail = "admin@bank.vn' --";
const unsafeRes = loginUnsafe(FAKE_USERS, attackEmail, 'wrong-pass');
assert.equal(unsafeRes.bypassed, true);
assert.equal(unsafeRes.user?.role, 'ADMIN');

const safeRes = loginParameterized(FAKE_USERS, attackEmail, 'wrong-pass');
assert.equal(safeRes.user, null);
assert.equal(safeRes.bypassed, false);

const validRes = loginParameterized(FAKE_USERS, 'an@gmail.com', '123456');
assert.equal(validRes.user?.id, 2);

console.log('PASS: Lab m10-03-sqli-parameterized verified!');
