import http from 'node:http';
import crypto from 'node:crypto';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

export const acceptKey = (key) => crypto.createHash('sha1').update(key + GUID).digest('base64');

// Giải mã 1 frame client->server (đã mask). Trả { opcode, payload } hoặc null nếu chưa đủ dữ liệu.
export function decodeFrame(buf) {
  if (buf.length < 2) return null;
  const opcode = buf[0] & 0x0f;
  const masked = (buf[1] & 0x80) !== 0;
  let len = buf[1] & 0x7f;
  let off = 2;
  if (len === 126) {
    if (buf.length < 4) return null;
    len = buf.readUInt16BE(2);
    off = 4;
  }
  const maskKey = masked ? buf.subarray(off, off + 4) : null;
  if (masked) off += 4;
  if (buf.length < off + len) return null;
  const payload = Buffer.from(buf.subarray(off, off + len));
  if (maskKey) for (let i = 0; i < payload.length; i++) payload[i] ^= maskKey[i % 4];
  return { opcode, payload };
}

// Mã hóa frame server->client (không mask).
export function encodeFrame(text, opcode = 0x1) {
  const payload = Buffer.from(text);
  if (payload.length > 125) throw new Error('lab chỉ hỗ trợ payload <= 125 byte');
  return Buffer.concat([Buffer.from([0x80 | opcode, payload.length]), payload]);
}

export function createWsServer() {
  const server = http.createServer((req, res) => res.writeHead(426).end('Upgrade Required'));
  server.on('upgrade', (req, socket) => {
    const key = req.headers['sec-websocket-key'];
    if (req.headers.upgrade?.toLowerCase() !== 'websocket' || !key) {
      socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
      return;
    }
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        `Sec-WebSocket-Accept: ${acceptKey(key)}\r\n\r\n`,
    );
    socket.on('data', (chunk) => {
      const f = decodeFrame(chunk);
      if (!f) return;
      if (f.opcode === 0x8) return socket.end(Buffer.from([0x88, 0x00]));
      if (f.opcode === 0x1) socket.write(encodeFrame(f.payload.toString('utf8')));
    });
  });
  return server;
}
