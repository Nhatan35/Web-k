import dgram from 'node:dgram';

const client = dgram.createSocket('udp4');
const message = Buffer.from('Xin chao UDP khong can bat tay!');

client.on('message', (msg) => {
  console.log('Server UDP phản hồi:', msg.toString());
  client.close();
});

client.send(message, 41234, '127.0.0.1', (err) => {
  if (err) console.error('Lỗi gửi:', err);
  else console.log('Đã bắn gói UDP đi (không cần bắt tay 3 bước)!');
});
