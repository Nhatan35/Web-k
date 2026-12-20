import http from 'node:http';
import crypto from 'node:crypto';

export function etagOf(body) {
  return 'W/"' + crypto.createHash('sha1').update(body).digest('hex').slice(0, 16) + '"';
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
      const etag = etagOf(body);
      const inm = req.headers['if-none-match'];
      if (inm && inm.split(',').map((s) => s.trim()).includes(etag)) {
        res.writeHead(304, { ETag: etag, 'Cache-Control': 'no-cache' }).end();
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json', ETag: etag, 'Cache-Control': 'no-cache' });
      res.end(body);
      return;
    }
    res.writeHead(404).end();
  });
}
