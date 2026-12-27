import { describe, expect, it } from 'vitest';
import {
  clearWrongQuestion,
  createDefaultState,
  exportStudyNotebookMarkdown,
  isLessonCompleted,
  recordQuizResult,
  recordStepVisit,
  saveFeynmanNote,
  toggleLabStepChecked,
} from './store/progress';
import { getShuffledOptionOrder, gradeQuiz } from './quiz/QuizEngine';
import { resolveDnsQuery } from './simulators/DnsResolverSim';
import { simulateTransport } from './simulators/TcpHandshakeSim';
import { calculateCidr } from './simulators/NatCidrSim';
import { generateMathDrill } from './components/PracticePage';
import {
  createInitialTerminalState,
  executeTerminalCommand,
} from './terminal/commandEngine';
import { buildSimulatedHttp } from './simulators/HttpBuilderSim';
import { evaluateCookieSecurity } from './simulators/CookieInspectorSim';
import { simulateTls13 } from './simulators/TlsHandshakeSim';
import { STATUS_CASES } from './simulators/StatusDetectiveSim';
import { evaluateCors } from './simulators/CorsPlaygroundSim';
import { simulateCacheRequest } from './simulators/CacheSim';
import { routeLbRequest, type LbServer } from './simulators/LoadBalancerSim';
import { simulateFlakyPayment } from './simulators/RetryIdempotencySim';
import { consumeToken, refillToken } from './simulators/RateLimiterSim';
import { LESSONS } from './content/lessons';
import { GLOSSARY_TERMS } from './content/glossary';

describe('Glossary integrity', () => {
  it('has 80+ unique glossary terms with zero duplicate keys', () => {
    const terms = GLOSSARY_TERMS.map((t) => t.term);
    expect(terms.length).toBeGreaterThanOrEqual(80);
    expect(new Set(terms).size).toBe(terms.length);
  });
});

describe('Progress store', () => {
  it('marks lesson complete only when diagram finished AND quiz >= 70%', () => {
    let s = createDefaultState();
    s = recordStepVisit(s, 'm1-05-dns', 0, 8);
    expect(isLessonCompleted(s.lessons['m1-05-dns'])).toBe(false);

    s = recordStepVisit(s, 'm1-05-dns', 7, 8);
    expect(s.lessons['m1-05-dns'].diagramCompleted).toBe(true);

    s = recordQuizResult(s, 'm1-05-dns', 3, 5, ['q1', 'q2']); // 60%
    expect(isLessonCompleted(s.lessons['m1-05-dns'])).toBe(false);

    s = recordQuizResult(s, 'm1-05-dns', 4, 5, ['q1']); // 80%
    expect(isLessonCompleted(s.lessons['m1-05-dns'])).toBe(true);
  });

  it('persists Feynman self-explanation note, Lab step checkboxes, and Markdown notebook export', () => {
    let s = createDefaultState();
    s = saveFeynmanNote(s, 'm1-05-dns', 'DNS là danh bạ của Internet');
    expect(s.lessons['m1-05-dns'].feynmanNote).toBe('DNS là danh bạ của Internet');

    s = toggleLabStepChecked(s, 'm1-05-dns', 0);
    s = toggleLabStepChecked(s, 'm1-05-dns', 2);
    expect(s.lessons['m1-05-dns'].labCheckedSteps).toEqual([0, 2]);
    s = toggleLabStepChecked(s, 'm1-05-dns', 0);
    expect(s.lessons['m1-05-dns'].labCheckedSteps).toEqual([2]);

    const md = exportStudyNotebookMarkdown(s, [
      { code: '01', title: 'Nền tảng mạng', lessons: [{ slug: 'm1-05-dns', code: '1.5', title: 'DNS' }] },
    ]);
    expect(md).toContain('Sổ tay Học tập');
    expect(md).toContain('DNS là danh bạ của Internet');
  });
});

describe('Quiz grading', () => {
  it('grades correctly with 70% pass threshold', () => {
    const dnsLesson = LESSONS.find((l) => l.slug === 'm1-05-dns')!;
    const allCorrect = Object.fromEntries(dnsLesson.quiz.map((q) => [q.id, q.correctIndex]));
    const res = gradeQuiz(dnsLesson.quiz, allCorrect);
    expect(res.score).toBe(dnsLesson.quiz.length);
    expect(res.passed).toBe(true);
    expect(res.wrongIds).toEqual([]);
  });

  it('distributes displayed correct answer positions across A-D deterministically', () => {
    const dnsLesson = LESSONS.find((l) => l.slug === 'm1-05-dns')!;
    const displayedPositions = dnsLesson.quiz.map((q) => {
      const order = getShuffledOptionOrder(q.id, q.options.length);
      expect(new Set(order).size).toBe(q.options.length);
      return order.indexOf(q.correctIndex);
    });
    expect(new Set(displayedPositions).size).toBeGreaterThanOrEqual(2);
  });
});

describe('DNS Resolver simulator', () => {
  it('returns cache MISS first, HIT within TTL, and MISS after TTL expires', () => {
    const t0 = 1_000_000;
    const r1 = resolveDnsQuery('shopee.vn', {}, t0, true, 30);
    expect(r1.cacheHit).toBe(false);
    expect(r1.totalMs).toBeGreaterThan(50);

    const r2 = resolveDnsQuery('shopee.vn', r1.nextCache, t0 + 10_000, true, 30);
    expect(r2.cacheHit).toBe(true);
    expect(r2.totalMs).toBe(1);

    const r3 = resolveDnsQuery('shopee.vn', r1.nextCache, t0 + 35_000, true, 30);
    expect(r3.cacheHit).toBe(false);
  });
});

describe('TCP vs UDP simulator', () => {
  it('TCP retransmits and delivers when packet drops; UDP loses data', () => {
    const tcp = simulateTransport('TCP', true);
    expect(tcp.delivered).toBe(true);
    expect(tcp.events.some((e) => e.label.includes('RETRANSMIT'))).toBe(true);

    const udp = simulateTransport('UDP', true);
    expect(udp.delivered).toBe(false);
  });
});

describe('CIDR calculator & Practice drills', () => {
  it('computes accurate CIDR masks and usable hosts for /24, /26, /30', () => {
    expect(calculateCidr(24)).toMatchObject({ mask: '255.255.255.0', usableHosts: 254 });
    expect(calculateCidr(26)).toMatchObject({ mask: '255.255.255.192', usableHosts: 62 });
    expect(calculateCidr(30)).toMatchObject({ mask: '255.255.255.252', usableHosts: 2 });
  });

  it('generates valid math drills across CIDR, RTT, MTU, CDN origin QPS, and bandwidth kinds', () => {
    expect(generateMathDrill(0).answer).toBe(254);
    expect(generateMathDrill(1).answer).toBe(60);
    expect(generateMathDrill(2).answer).toBe(Math.ceil((15 * 1024) / 1460));
    expect(generateMathDrill(3).answer).toBe(50);
    expect(generateMathDrill(4).answer).toBe(20);
  });

  it('clears fixed wrong questions during spaced repetition review', () => {
    let s = createDefaultState();
    s = recordQuizResult(s, 'm1-05-dns', 3, 5, ['q1', 'q2']);
    s = clearWrongQuestion(s, 'm1-05-dns', 'q1');
    expect(s.lessons['m1-05-dns'].wrongQuestionIds).toEqual(['q2']);
  });
});

describe('Interactive Terminal command engine', () => {
  it('simulates stateful TCP server port 4000, EADDRINUSE, and client echo', () => {
    let st = createInitialTerminalState();
    const cFail = executeTerminalCommand('node client.mjs', st);
    expect(cFail.isError).toBe(true);
    expect(cFail.output).toContain('ECONNREFUSED');

    const s1 = executeTerminalCommand('node server.mjs', st);
    expect(s1.isError).toBeFalsy();
    st = s1.nextState;

    const s2 = executeTerminalCommand('node server.mjs', st);
    expect(s2.isError).toBe(true);
    expect(s2.output).toContain('EADDRINUSE');

    const cOk = executeTerminalCommand('node client.mjs', st);
    expect(cOk.output).toContain('[ECHO] Xin chao TCP Server!');
  });

  it('tracks DNS cache HIT and /flushdns reset, plus warns on Windows curl alias', () => {
    let st = createInitialTerminalState();
    const r1 = executeTerminalCommand('nslookup shopee.vn', st);
    expect(r1.output).toContain('Root → TLD → Authoritative');
    st = r1.nextState;

    const r2 = executeTerminalCommand('nslookup shopee.vn', st);
    expect(r2.output).toContain('Cache HIT');

    const flush = executeTerminalCommand('ipconfig /flushdns', st);
    st = flush.nextState;
    const r3 = executeTerminalCommand('nslookup shopee.vn', st);
    expect(r3.output).toContain('Root → TLD → Authoritative');

    const curlWarn = executeTerminalCommand('curl https://shopee.vn', st);
    expect(curlWarn.isError).toBe(true);
    expect(curlWarn.hint).toContain('curl.exe');
  });
});

describe('Module 2 HTTP simulators', () => {
  it('encodes Vietnamese query strings and enforces 401 when POST lacks Authorization', () => {
    const unauth = buildSimulatedHttp({
      method: 'POST',
      path: '/orders',
      query: 'áo dài',
      accept: 'application/json',
      hasAuth: false,
      body: '{}',
    });
    expect(unauth.statusCode).toBe(401);
    expect(unauth.encodedUrl).toContain('%C3%A1o');

    const created = buildSimulatedHttp({
      method: 'POST',
      path: '/orders',
      query: '',
      accept: 'application/json',
      hasAuth: true,
      body: '{"qty":1}',
    });
    expect(created.statusCode).toBe(201);
  });

  it('evaluates Cookie HttpOnly, Secure, and SameSite flags accurately', () => {
    const weak = evaluateCookieSecurity({ httpOnly: false, secure: false, sameSite: 'None', maxAge: 3600 });
    expect(weak.xssSafe).toBe(false);
    expect(weak.httpSniffSafe).toBe(false);
    expect(weak.csrfPostSafe).toBe(false);

    const strong = evaluateCookieSecurity({ httpOnly: true, secure: true, sameSite: 'Lax', maxAge: 86400 });
    expect(strong.xssSafe).toBe(true);
    expect(strong.httpSniffSafe).toBe(true);
    expect(strong.csrfPostSafe).toBe(true);
    expect(strong.header).toContain('HttpOnly; Secure; SameSite=Lax');
  });

  it('blocks MITM fake certificates in TLS 1.3 and ships 6 Status Detective cases', () => {
    expect(simulateTls13(false).secureEstablished).toBe(true);
    expect(simulateTls13(true).secureEstablished).toBe(false);
    expect(STATUS_CASES.length).toBeGreaterThanOrEqual(6);
  });
});

describe('Modules 3-11 interactive simulators', () => {
  it('blocks CORS wildcard (*) when credentials are included, allows explicit origin', () => {
    const blocked = evaluateCors({
      frontendOrigin: 'http://localhost:5173',
      method: 'DELETE',
      customAuthHeader: true,
      includeCredentials: true,
      serverAllowOrigin: '*',
      serverAllowCredentials: true,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.needsPreflight).toBe(true);

    const ok = evaluateCors({
      frontendOrigin: 'http://localhost:5173',
      method: 'DELETE',
      customAuthHeader: true,
      includeCredentials: true,
      serverAllowOrigin: 'http://localhost:5173',
      serverAllowCredentials: true,
    });
    expect(ok.allowed).toBe(true);
  });

  it('simulates Cache-Control HIT, ETag 304, and 200 refresh accurately', () => {
    expect(simulateCacheRequest(15, 60, false).outcome).toBe('CACHE_HIT_LOCAL');
    expect(simulateCacheRequest(90, 60, false).outcome).toBe('REVALIDATED_304');
    expect(simulateCacheRequest(90, 60, true).outcome).toBe('FETCHED_200');
  });

  it('routes load balancer traffic skipping unhealthy servers and supporting least-connections', () => {
    const servers: LbServer[] = [
      { id: 's1', name: 'S1', healthy: false, activeConns: 0, handledTotal: 0 },
      { id: 's2', name: 'S2', healthy: true, activeConns: 5, handledTotal: 10 },
      { id: 's3', name: 'S3', healthy: true, activeConns: 1, handledTotal: 2 },
    ];
    expect(routeLbRequest(servers, 'round-robin', 0).targetId).toBe('s2');
    expect(routeLbRequest(servers, 'least-connections', 0).targetId).toBe('s3');
  });

  it('prevents double-charge on flaky retries when Idempotency-Key is enabled', () => {
    const unsafe = simulateFlakyPayment(2_000_000, 500_000, 3, false);
    expect(unsafe.chargesExecuted).toBe(3);
    expect(unsafe.balanceAfter).toBe(500_000);

    const safe = simulateFlakyPayment(2_000_000, 500_000, 3, true);
    expect(safe.chargesExecuted).toBe(1);
    expect(safe.balanceAfter).toBe(1_500_000);
  });

  it('enforces Token Bucket 429 when tokens run out and refills cleanly', () => {
    let bucket = { tokens: 2, capacity: 2 };
    const r1 = consumeToken(bucket);
    expect(r1.status).toBe(200);
    const r2 = consumeToken(r1.next);
    expect(r2.status).toBe(200);
    const r3 = consumeToken(r2.next);
    expect(r3.status).toBe(429);

    bucket = refillToken(r3.next, 1);
    expect(bucket.tokens).toBe(1);
  });
});
