import dgram from 'node:dgram';

const server = dgram.createSocket('udp4');

server.on('message', (msg, rinfo) => {
  console.log(`Nhận UDP từ ${rinfo.address}:${rinfo.port} -> ${msg.toString()}`);
  const reply = Buffer.from(`[UDP-ACK] ${msg.toString()}`);
  server.send(reply, rinfo.port, rinfo.address);
});

server.bind(41234, '127.0.0.1', () => {
  console.log('UDP Server đang lắng nghe tại 127.0.0.1:41234');
});
