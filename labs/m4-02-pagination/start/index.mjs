import http from 'node:http';

const ITEMS = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, name: `Item ${i + 1}` }));

export function encodeCursor(id) {
  // TODO 1: base64url của JSON { id }
  throw new Error('TODO 1');
}
export function decodeCursor(c) {
  // TODO 2: giải mã; trả null nếu cursor hỏng
  throw new Error('TODO 2');
}

export function page(items, { limit = 10, cursor } = {}) {
  // TODO 3: lấy limit+1 phần tử có id > id trong cursor để biết còn trang sau không.
  //   Trả { items, nextCursor } (nextCursor = null ở trang cuối); cursor hỏng -> trả null.
  throw new Error('TODO 3');
}

export function createPaginationServer(items = ITEMS) {
  return http.createServer((req, res) => {
    // TODO 4: GET /items?limit=&cursor= -> 200 JSON từ page(); cursor hỏng -> 400
    res.writeHead(501).end();
  });
}
