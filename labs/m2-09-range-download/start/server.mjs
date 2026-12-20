import http from 'node:http';

// TODO: Tạo buffer dữ liệu 1000 byte; nếu có header Range: bytes=start-end → trả 206 Partial Content + Content-Range
console.log('Hoàn thiện Lab 2.9 Range Request với:', typeof http.createServer);
