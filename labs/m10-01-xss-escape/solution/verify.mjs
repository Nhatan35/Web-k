import assert from 'node:assert/strict';
import { escapeHtml, renderCommentCard } from './index.mjs';

const payloads = [
  '<script>alert(1)</script>',
  '<img src="x" onerror="alert(\'xss\')">',
  '"><svg/onload=alert(1)>',
];

for (const p of payloads) {
  const safe = escapeHtml(p);
  assert.ok(!safe.includes('<'), `Raw < leaked in: ${safe}`);
  assert.ok(!safe.includes('>'), `Raw > leaked in: ${safe}`);
}

const html = renderCommentCard('<b>Hacker</b>', payloads[0]);
assert.ok(html.includes('&lt;script&gt;'));
assert.ok(!html.includes('<script>'));
console.log('PASS: Lab m10-01-xss-escape verified!');
