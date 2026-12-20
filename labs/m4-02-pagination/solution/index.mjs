import http from 'node:http';

const ITEMS = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, name: `Item ${i + 1}` }));

export const encodeCursor = (id) => Buffer.from(JSON.stringify({ id })).toString('base64url');
export function decodeCursor(c) {
  try {
    const { id } = JSON.parse(Buffer.from(c, 'base64url').toString('utf8'));
    return Number.isInteger(id) ? id : null;
  } catch {
    return null;
  }
}

export function page(items, { limit = 10, cursor } = {}) {
  limit = Math.min(Math.max(Number(limit) || 10, 1), 50);
  let afterId = 0;
  if (cursor) {
    afterId = decodeCursor(cursor);
    if (afterId === null) return null;
  }
  const slice = items.filter((x) => x.id > afterId).slice(0, limit + 1);
  const hasMore = slice.length > limit;
  const data = hasMore ? slice.slice(0, limit) : slice;
  return { items: data, nextCursor: hasMore ? encodeCursor(data[data.length - 1].id) : null };
}

export function createPaginationServer(items = ITEMS) {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    if (req.method !== 'GET' || url.pathname !== '/items') return res.writeHead(404).end();
    const result = page(items, {
      limit: url.searchParams.get('limit') ?? 10,
      cursor: url.searchParams.get('cursor') ?? undefined,
    });
    if (!result) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'invalid cursor' }));
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(result));
  });
}
