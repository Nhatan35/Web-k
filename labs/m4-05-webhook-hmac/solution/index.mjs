import crypto from 'node:crypto';

export function sign(secret, timestamp, body) {
  const sig = crypto.createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
  return `t=${timestamp},v1=${sig}`;
}

export function verifyWebhook({ secret, header, body, now = Math.floor(Date.now() / 1000), toleranceSec = 300 }) {
  const parts = Object.fromEntries(
    String(header || '').split(',').map((p) => p.trim().split('=')),
  );
  const t = Number(parts.t);
  if (!Number.isFinite(t) || !parts.v1) return { ok: false, reason: 'malformed' };
  if (Math.abs(now - t) > toleranceSec) return { ok: false, reason: 'stale' };
  const expected = Buffer.from(sign(secret, t, body).split('v1=')[1], 'hex');
  const got = Buffer.from(parts.v1, 'hex');
  if (got.length !== expected.length || !crypto.timingSafeEqual(got, expected)) {
    return { ok: false, reason: 'bad-signature' };
  }
  return { ok: true };
}
