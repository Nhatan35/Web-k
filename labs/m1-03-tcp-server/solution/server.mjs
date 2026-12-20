import net from 'node:net';

const HOST = '127.0.0.1';
const PORT = 4000;

const server = net.createServer((socket) => {
  console.log(`Khách mới kết nối từ ${socket.remoteAddress}:${socket.remotePort}`);

  socket.on('data', (chunk) => {
    const msg = chunk.toString().trim();
    console.log('Nhận được:', msg);
    socket.write(`[ECHO] ${msg}\n`);
  });

  socket.on('end', () => {
    console.log('Khách đã đóng kết nối.');
  });
});

server.listen(PORT, HOST, () => {
  console.log(`TCP Server đang lắng nghe tại ${HOST}:${PORT}...`);
});
