import { describe, expect, it } from 'vitest';
import { nextBackoffMs } from './simulators/WebSocketHeartbeatSim';
import { makeChallenge, verifyPkce } from './simulators/OAuthPkceSim';
import { runSaga } from './simulators/SagaCompensationSim';
import { initialBreaker, nextBreakerState } from './simulators/CircuitBreakerSim';
import { containsXssPayload, escapeHtml } from './simulators/XssDemoSim';
import { buildUnsafeQuery, isInjectionAttempt } from './simulators/SqliDemoSim';
import { computeTimings } from './simulators/RenderStrategySim';
import { createInitialQueueState, processQueueTick } from './simulators/QueueDlqSim';
import { computeWaterfallTiming } from './simulators/WaterfallLatencySim';
import { evaluateWebhookHmac } from './simulators/WebhookHmacSim';
import { evaluateSecurityHeaders } from './simulators/SecurityHeadersSim';
import { computeRangeAbr } from './simulators/RangeAbrSim';

describe('8 new interactive simulators (pure logic)', () => {
  it('computes capped exponential backoff with jitter', () => {
    expect(nextBackoffMs(0, 500, 8000, () => 1)).toBe(500);
    expect(nextBackoffMs(3, 500, 8000, () => 1)).toBe(4000);
    expect(nextBackoffMs(10, 500, 8000, () => 1)).toBe(8000);
    expect(nextBackoffMs(2, 500, 8000, () => 0.5)).toBe(1000);
  });

  it('verifies OAuth PKCE code_verifier against challenge and rejects forged verifier', () => {
    const verifier = 'secret_verifier_2026_abc';
    const challenge = makeChallenge(verifier);
    expect(verifyPkce(verifier, challenge)).toBe(true);
    expect(verifyPkce('attacker_guess', challenge)).toBe(false);
  });

  it('runs Saga forward on success and runs reverse compensations on failure', () => {
    const steps = ['Tạo đơn', 'Trừ tiền', 'Giữ kho', 'Giao hàng'];
    const ok = runSaga(steps, null);
    expect(ok.success).toBe(true);
    expect(ok.events.every((e) => e.action === 'do')).toBe(true);

    const fail = runSaga(steps, 2);
    expect(fail.success).toBe(false);
    expect(fail.compensated).toEqual(['Trừ tiền', 'Tạo đơn']);
  });

  it('transitions Circuit Breaker closed -> open -> half-open -> closed', () => {
    let b = initialBreaker();
    b = nextBreakerState(b, 'failure', 1000);
    b = nextBreakerState(b, 'failure', 2000);
    expect(b.status).toBe('closed');
    b = nextBreakerState(b, 'failure', 3000);
    expect(b.status).toBe('open');

    // Before cooldown expires
    b = nextBreakerState(b, 'tick', 6000);
    expect(b.status).toBe('open');
    // After cooldown expires (5000ms)
    b = nextBreakerState(b, 'tick', 8500);
    expect(b.status).toBe('half-open');
    // Probe succeeds -> closes again
    b = nextBreakerState(b, 'success', 9000);
    expect(b.status).toBe('closed');
    expect(b.failures).toBe(0);
  });

  it('escapes HTML entities and detects XSS payloads', () => {
    const raw = '<script>alert("xss")</script>';
    expect(containsXssPayload(raw)).toBe(true);
    expect(containsXssPayload('Xin chào shop!')).toBe(false);
    const safe = escapeHtml(raw);
    expect(safe).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
  });

  it('detects SQL Injection attempts and builds concatenated query preview', () => {
    expect(isInjectionAttempt("admin@bank.vn' --")).toBe(true);
    expect(isInjectionAttempt("' OR '1'='1'")).toBe(true);
    expect(isInjectionAttempt('an@gmail.com')).toBe(false);
    expect(buildUnsafeQuery("admin' --", 'x')).toContain("email = 'admin' --'");
  });

  it('orders FCP as SSG < SSR < CSR for typical web payload', () => {
    const timings = computeTimings({ networkRttMs: 80, dbQueryMs: 160, jsBundleKb: 250 });
    const byKind = Object.fromEntries(timings.map((t) => [t.strategy, t]));
    expect(byKind.ssg.fcpMs).toBeLessThan(byKind.ssr.fcpMs);
    expect(byKind.ssr.fcpMs).toBeLessThan(byKind.csr.fcpMs);
  });

  it('routes poison messages to DLQ after maxRetries while ACK-ing normal jobs', () => {
    let q = createInitialQueueState(3);
    for (let i = 0; i < 6; i++) {
      q = processQueueTick(q);
    }
    expect(q.pending.length).toBe(0);
    expect(q.completed.map((j) => j.id)).toEqual(['job-1', 'job-3']);
    expect(q.dlq.map((j) => j.id)).toEqual(['job-2']);
    expect(q.dlq[0].attempts).toBe(3);
  });

  it('computes accurate 6-phase DevTools waterfall timing across regions & TLS versions', () => {
    const vn = computeWaterfallTiming({
      region: 'vn',
      dnsCached: true,
      tls13: true,
      backendMs: 50,
      payloadKb: 100,
      bandwidthMbps: 50,
    });
    const us = computeWaterfallTiming({
      region: 'us',
      dnsCached: false,
      tls13: false,
      backendMs: 50,
      payloadKb: 100,
      bandwidthMbps: 50,
    });
    expect(vn.dnsMs).toBe(1);
    expect(us.tlsMs).toBeGreaterThan(vn.tlsMs * 10);
    expect(us.totalMs).toBeGreaterThan(vn.totalMs + 500);
  });

  it('validates Webhook HMAC signatures and rejects tampered payload or stale replay timestamps', () => {
    const body = '{"orderId":"ORD-1","amount":500000}';
    const ok = evaluateWebhookHmac({
      secret: 'sec_1',
      originalBody: body,
      receivedBody: body,
      sentTimestamp: 1000,
      nowTimestamp: 1050,
    });
    expect(ok.httpStatus).toBe(200);

    const tampered = evaluateWebhookHmac({
      secret: 'sec_1',
      originalBody: body,
      receivedBody: '{"orderId":"ORD-1","amount":5000}',
      sentTimestamp: 1000,
      nowTimestamp: 1050,
    });
    expect(tampered.httpStatus).toBe(401);

    const replay = evaluateWebhookHmac({
      secret: 'sec_1',
      originalBody: body,
      receivedBody: body,
      sentTimestamp: 1000,
      nowTimestamp: 1600,
    });
    expect(replay.httpStatus).toBe(400);
  });

  it('grades OWASP Security Headers from F (0/100) to A+ (100/100)', () => {
    const none = evaluateSecurityHeaders({
      hsts: false,
      csp: false,
      frameDeny: false,
      noSniff: false,
      referrerStrict: false,
    });
    expect(none.score).toBe(0);
    expect(none.grade).toBe('F');

    const full = evaluateSecurityHeaders({
      hsts: true,
      csp: true,
      frameDeny: true,
      noSniff: true,
      referrerStrict: true,
    });
    expect(full.score).toBe(100);
    expect(full.grade).toBe('A+');
  });

  it('computes HTTP 206 Partial Content Range & HLS ABR quality, falling back to 200 on ETag mismatch', () => {
    const ok = computeRangeAbr({ seekSec: 40, network: '3g', etagChanged: false });
    expect(ok.statusCode).toBe(206);
    expect(ok.quality).toBe('360p');
    expect(ok.contentLength).toBe(ok.endByte - ok.startByte + 1);

    const mismatch = computeRangeAbr({ seekSec: 40, network: 'wifi', etagChanged: true });
    expect(mismatch.statusCode).toBe(200);
    expect(mismatch.quality).toBe('1080p');
  });
});
