import http from 'node:http';

export function createPaymentServer(initialBalance = 2_000_000) {
  let balance = initialBalance;
  const receipts = new Map();

  const server = http.createServer(async (req, res) => {
    if (req.method === 'POST' && req.url === '/transfer') {
      const key = req.headers['idempotency-key'];
      if (!key || typeof key !== 'string') {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Thiếu header Idempotency-Key' }));
        return;
      }

      if (receipts.has(key)) {
        res.writeHead(200, { 'Content-Type': 'application/json', 'X-Idempotent-Replay': 'true' });
        res.end(JSON.stringify(receipts.get(key)));
        return;
      }

      const chunks = [];
      for await (const c of req) chunks.push(c);
      const { amount = 0 } = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
      balance -= amount;
      const receipt = { ok: true, idempotencyKey: key, charged: amount, balanceAfter: balance };
      receipts.set(key, receipt);

      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(receipt));
      return;
    }

    res.writeHead(404);
    res.end('Not Found');
  });

  server.getBalance = () => balance;
  return server;
}
