import net from 'node:net';

// Self-contained automated verification for Lab 1.3
const server = net.createServer((socket) => {
  socket.on('data', (chunk) => {
    socket.write(`[ECHO] ${chunk.toString().trim()}\n`);
  });
});

server.listen(0, '127.0.0.1', () => {
  const { port } = server.address();
  const client = net.createConnection({ host: '127.0.0.1', port }, () => {
    client.write('Kiem tra TCP');
  });

  client.on('data', (chunk) => {
    const reply = chunk.toString().trim();
    if (reply !== '[ECHO] Kiem tra TCP') {
      console.error('❌ Unexpected reply:', reply);
      process.exit(1);
    }
    console.log(`✅ Lab 1.3 TCP Echo passed on 127.0.0.1:${port} (client ephemeral port :${client.localPort})`);
    client.end();
    server.close();
  });
});
