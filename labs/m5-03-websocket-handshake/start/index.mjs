import http from 'node:http';
import crypto from 'node:crypto';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

export function acceptKey(key) {
  // TODO 1: base64( sha1( key + GUID ) )  — RFC 6455 §4.2.2
  throw new Error('TODO 1');
}

export function decodeFrame(buf) {
  // TODO 2: đọc opcode (byte0 & 0x0f), cờ mask (byte1 & 0x80), độ dài (byte1 & 0x7f),
  //   lấy 4 byte mask key rồi XOR payload. Trả { opcode, payload }.
  throw new Error('TODO 2');
}

export function encodeFrame(text, opcode = 0x1) {
  // TODO 3: byte0 = 0x80 | opcode (FIN), byte1 = độ dài (không mask), sau đó payload
  throw new Error('TODO 3');
}

export function createWsServer() {
  const server = http.createServer((req, res) => res.writeHead(426).end());
  server.on('upgrade', (req, socket) => {
    // TODO 4: ghi "HTTP/1.1 101 Switching Protocols" kèm Upgrade, Connection, Sec-WebSocket-Accept
    // TODO 5: socket.on('data') -> decodeFrame -> echo lại bằng encodeFrame
  });
  return server;
}
