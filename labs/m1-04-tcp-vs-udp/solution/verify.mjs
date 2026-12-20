import dgram from 'node:dgram';

const server = dgram.createSocket('udp4');
const client = dgram.createSocket('udp4');

server.on('message', (msg, rinfo) => {
  server.send(Buffer.from(`[UDP-OK] ${msg.toString()}`), rinfo.port, rinfo.address);
});

server.bind(0, '127.0.0.1', () => {
  const { port } = server.address();
  client.on('message', (reply) => {
    if (reply.toString() !== '[UDP-OK] Ping UDP') {
      console.error('❌ Unexpected UDP reply:', reply.toString());
      process.exit(1);
    }
    console.log(`✅ Lab 1.4 UDP datagram passed on 127.0.0.1:${port}`);
    client.close();
    server.close();
  });
  client.send(Buffer.from('Ping UDP'), port, '127.0.0.1');
});
