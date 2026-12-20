import net from 'node:net';

// TODO: Tạo TCP server bằng net.createServer((socket) => { ... })
// Khi nhận data, trả lại `[ECHO] ` + data.toString()
// Lắng nghe trên 127.0.0.1 cổng 4000
console.log('Hãy hoàn thiện server TCP bằng module net:', typeof net.createServer);
