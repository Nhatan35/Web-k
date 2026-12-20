import { createRangeServer } from './server.mjs';

const server = createRangeServer();
server.listen(0, '127.0.0.1', async () => {
  const { port } = server.address();
  try {
    const r206 = await fetch(`http://127.0.0.1:${port}/file.txt`, {
      headers: { Range: 'bytes=0-9' },
    });
    const body = await r206.text();
    const contentRange = r206.headers.get('content-range');
    if (r206.status !== 206 || body !== '0123456789' || contentRange !== 'bytes 0-9/1000') {
      throw new Error(`Unexpected 206: status=${r206.status}, body=${body}, cr=${contentRange}`);
    }

    const r416 = await fetch(`http://127.0.0.1:${port}/file.txt`, {
      headers: { Range: 'bytes=5000-6000' },
    });
    if (r416.status !== 416) throw new Error(`Expected 416, got ${r416.status}`);

    console.log(`✅ Lab 2.9 HTTP Range (206 Partial Content & 416) passed on :${port}`);
  } finally {
    server.close();
  }
});
