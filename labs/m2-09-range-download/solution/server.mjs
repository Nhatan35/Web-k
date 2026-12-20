import http from 'node:http';

export function createRangeServer() {
  const sampleData = Buffer.from('0123456789'.repeat(100), 'utf8'); // 1000 bytes

  return http.createServer((req, res) => {
    const total = sampleData.length;
    const rangeHeader = req.headers.range;

    if (!rangeHeader) {
      res.writeHead(200, {
        'Accept-Ranges': 'bytes',
        'Content-Length': total,
        'Content-Type': 'text/plain',
      });
      res.end(sampleData);
      return;
    }

    const match = rangeHeader.match(/bytes=(\d+)-(\d*)/);
    if (!match) {
      res.writeHead(416, { 'Content-Range': `bytes */${total}` });
      res.end();
      return;
    }

    const start = Number(match[1]);
    const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
    if (start >= total || start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${total}` });
      res.end();
      return;
    }

    const chunk = sampleData.subarray(start, end + 1);
    res.writeHead(206, {
      'Accept-Ranges': 'bytes',
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Content-Length': chunk.length,
      'Content-Type': 'text/plain',
    });
    res.end(chunk);
  });
}
