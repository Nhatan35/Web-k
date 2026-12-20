import http from 'node:http';

// TODO: Tạo server bằng http.createServer((req, res) => { ... })
// Nếu GET /hello → trả 200 OK JSON {"message":"Xin chao HTTP thuan!"}
// Các đường dẫn khác → trả 404 Not Found JSON {"error":"Not Found"}
console.log('Hoàn thiện HTTP server thuần với:', typeof http.createServer);
