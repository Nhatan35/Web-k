import { createSessionServer } from './server.mjs';

const server = createSessionServer();
server.listen(0, '127.0.0.1', async () => {
  const { port } = server.address();
  try {
    const r0 = await fetch(`http://127.0.0.1:${port}/me`);
    if (r0.status !== 401) throw new Error('Expected 401 before login');

    const loginRes = await fetch(`http://127.0.0.1:${port}/login`, { method: 'POST' });
    const setCookie = loginRes.headers.get('set-cookie') ?? '';
    if (!setCookie.includes('HttpOnly') || !setCookie.includes('SameSite=Lax')) {
      throw new Error(`Missing security flags: ${setCookie}`);
    }
    const sidPair = setCookie.split(';')[0];

    const r1 = await fetch(`http://127.0.0.1:${port}/me`, {
      headers: { Cookie: sidPair },
    });
    const data = await r1.json();
    if (r1.status !== 200 || data.user !== 'Nguyen Van An') {
      throw new Error('Session lookup failed');
    }
    console.log(`✅ Lab 2.5 Session + Cookie (HttpOnly; SameSite=Lax) passed on :${port}`);
  } finally {
    server.close();
  }
});
