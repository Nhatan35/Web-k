import { createRawHttpServer } from './server.mjs';

const server = createRawHttpServer();
server.listen(0, '127.0.0.1', async () => {
  const { port } = server.address();
  try {
    const r1 = await fetch(`http://127.0.0.1:${port}/hello`);
    const j1 = await r1.json();
    const r2 = await fetch(`http://127.0.0.1:${port}/khong-ton-tai`);
    if (r1.status !== 200 || j1.message !== 'Xin chao HTTP thuan!' || r2.status !== 404) {
      throw new Error(`Unexpected response: ${r1.status}, ${r2.status}`);
    }
    console.log(`✅ Lab 2.1 Raw HTTP Server passed (200 OK & 404 Not Found on :${port})`);
  } finally {
    server.close();
  }
});
