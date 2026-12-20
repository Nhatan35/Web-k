import http from 'node:http';
import crypto from 'node:crypto';

export function etagOf(body) {
  // TODO 1: băm body (sha1) và trả về weak ETag dạng W/"<hex>"
  throw new Error('TODO 1');
}

export function createEtagServer() {
  let article = { title: 'Hello', version: 1 };
  return http.createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/article') {
      article = { ...article, version: article.version + 1 };
      res.writeHead(204).end();
      return;
    }
    if (req.method === 'GET' && req.url === '/article') {
      const body = JSON.stringify(article);
      // TODO 2: tính etag; nếu header If-None-Match khớp -> trả 304 (không body) kèm ETag
      // TODO 3: ngược lại trả 200 + ETag + Cache-Control: no-cache + body
      res.writeHead(501).end();
      return;
    }
    res.writeHead(404).end();
  });
}
