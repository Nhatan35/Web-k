import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import { acceptKey, createWsServer } from './index.mjs';

// Ví dụ chính thức trong RFC 6455 §1.3
assert.equal(acceptKey('dGhlIHNhbXBsZSBub25jZQ=='), 's3pPLMBiTxaQ9kYGzzhZRbK+xOo=');

const srv = createWsServer();
await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
const { port } = srv.address();

try {
  const key = crypto.randomBytes(16).toString('base64');
  const req = http.request({
    host: '127.0.0.1',
    port,
    headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Key': key, 'Sec-WebSocket-Version': '13' },
  });
  const reply = await new Promise((resolve, reject) => {
    req.on('upgrade', (res, socket) => {
      assert.equal(res.statusCode, 101);
      assert.equal(res.headers['sec-websocket-accept'], acceptKey(key));
      const text = Buffer.from('xin chào websocket');
      const mask = crypto.randomBytes(4);
      const masked = Buffer.from(text.map((b, i) => b ^ mask[i % 4]));
      socket.write(Buffer.concat([Buffer.from([0x81, 0x80 | text.length]), mask, masked]));
      socket.once('data', (d) => {
        socket.destroy();
        resolve(d);
      });
    });
    req.on('response', () => reject(new Error('server không nâng cấp lên WebSocket')));
    req.on('error', reject);
    req.end();
  });
  assert.equal(reply[0], 0x81);
  assert.equal(reply[1] & 0x80, 0, 'frame server->client không được mask');
  assert.equal(reply.subarray(2, 2 + (reply[1] & 0x7f)).toString('utf8'), 'xin chào websocket');

  console.log('PASS: Lab m5-03-websocket-handshake verified!');
} finally {
  srv.close();
  srv.closeAllConnections?.();
}
