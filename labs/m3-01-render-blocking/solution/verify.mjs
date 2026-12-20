import assert from 'node:assert/strict';
import { analyze } from './index.mjs';

const html = `<!doctype html><html><head>
<link rel="stylesheet" href="/main.css">
<link rel="stylesheet" href="/print.css" media="print">
<link rel="icon" href="/favicon.ico">
<script src="/vendor.js"></script>
<script src="/analytics.js" async></script>
<script src="/app.js" defer></script>
<script type="module" src="/main.mjs"></script>
<script>console.log('inline')</script>
</head><body></body></html>`;

const r = analyze(html);
assert.deepEqual(r.blockingScripts, ['/vendor.js']);
assert.deepEqual(r.blockingCss, ['/main.css']);
assert.equal(r.inlineScripts, 1);
assert.deepEqual(r.nonBlocking.sort(), ['/analytics.js', '/app.js', '/main.mjs', '/print.css']);

console.log('PASS: Lab m3-01-render-blocking verified!');
