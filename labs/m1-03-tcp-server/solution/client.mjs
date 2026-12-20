import net from 'node:net';

const client = net.createConnection({ host: '127.0.0.1', port: 4000 }, () => {
  console.log(`Đã kết nối! Cổng tạm của tôi là :${client.localPort}`);
  client.write('Xin chao TCP Server!');
});

client.on('data', (chunk) => {
  console.log('Server trả lời:', chunk.toString().trim());
  client.end();
});
