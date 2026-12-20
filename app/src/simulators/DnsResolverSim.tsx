import { useEffect, useState } from 'react';
import { Globe2, Trash2, Zap } from 'lucide-react';
import { IsometricNode } from '../diagram/IsometricNode';

export interface DnsCacheEntry {
  ip: string;
  expiresAtMs: number;
}

export interface DnsTraceStep {
  actor: string;
  action: string;
  ms: number;
}

export const DNS_RECORDS: Record<string, { ip: string; tld: string; ns: string }> = {
  'shopee.vn': { ip: '143.92.73.10', tld: '.vn TLD Server', ns: 'ns1.shopee.vn' },
  'vietcombank.com.vn': { ip: '203.162.131.88', tld: '.vn TLD Server', ns: 'ns1.vietcombank.com.vn' },
  'google.com': { ip: '142.250.199.78', tld: '.com TLD Server', ns: 'ns1.google.com' },
};

export function resolveDnsQuery(
  domain: string,
  cache: Record<string, DnsCacheEntry>,
  nowMs: number,
  cacheEnabled: boolean,
  ttlSeconds: number
): {
  ip: string;
  cacheHit: boolean;
  totalMs: number;
  trace: DnsTraceStep[];
  nextCache: Record<string, DnsCacheEntry>;
} {
  const rec = DNS_RECORDS[domain] ?? DNS_RECORDS['shopee.vn'];
  const existing = cache[domain];

  if (cacheEnabled && existing && existing.expiresAtMs > nowMs) {
    return {
      ip: existing.ip,
      cacheHit: true,
      totalMs: 1,
      trace: [
        {
          actor: 'Browser / OS Cache',
          action: `HIT! Tìm thấy ${domain} → ${existing.ip} (còn ${Math.ceil(
            (existing.expiresAtMs - nowMs) / 1000
          )}s TTL)`,
          ms: 1,
        },
      ],
      nextCache: cache,
    };
  }

  const trace: DnsTraceStep[] = [
    { actor: 'Browser / OS Cache', action: 'MISS (chưa có hoặc đã hết TTL)', ms: 1 },
    { actor: 'ISP Resolver (1.1.1.1)', action: `Nhận yêu cầu tìm ${domain}`, ms: 6 },
    { actor: 'Root Server (.)', action: `Trả về địa chỉ ${rec.tld}`, ms: 18 },
    { actor: rec.tld, action: `Trả về Authoritative NS: ${rec.ns}`, ms: 20 },
    { actor: rec.ns, action: `Trả về bản ghi A: ${rec.ip} (TTL=${ttlSeconds}s)`, ms: 19 },
  ];

  const totalMs = trace.reduce((sum, s) => sum + s.ms, 0);
  const nextCache = cacheEnabled
    ? { ...cache, [domain]: { ip: rec.ip, expiresAtMs: nowMs + ttlSeconds * 1000 } }
    : cache;

  return { ip: rec.ip, cacheHit: false, totalMs, trace, nextCache };
}

export function DnsResolverSim() {
  const [domain, setDomain] = useState('shopee.vn');
  const [cacheEnabled, setCacheEnabled] = useState(true);
  const [ttlSeconds, setTtlSeconds] = useState(30);
  const [cache, setCache] = useState<Record<string, DnsCacheEntry>>({});
  const [lastResult, setLastResult] = useState<ReturnType<typeof resolveDnsQuery> | null>(null);
  const [animStage, setAnimStage] = useState<number>(0);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  // Live 1-second TTL countdown tick
  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  // Animate hops sequentially on lookup
  useEffect(() => {
    if (!lastResult) return;
    if (lastResult.cacheHit) {
      setAnimStage(1);
      return;
    }
    setAnimStage(1);
    const timers = [
      setTimeout(() => setAnimStage(2), 450),
      setTimeout(() => setAnimStage(3), 900),
      setTimeout(() => setAnimStage(4), 1350),
      setTimeout(() => setAnimStage(5), 1800),
    ];
    return () => timers.forEach(clearTimeout);
  }, [lastResult]);

  const handleLookup = () => {
    const now = Date.now();
    setNowTick(now);
    const res = resolveDnsQuery(domain, cache, now, cacheEnabled, ttlSeconds);
    setCache(res.nextCache);
    setLastResult(res);
  };

  const rec = DNS_RECORDS[domain] ?? DNS_RECORDS['shopee.vn'];
  const activeEntry = cache[domain];
  const remainingTtl =
    activeEntry && activeEntry.expiresAtMs > nowTick
      ? Math.ceil((activeEntry.expiresAtMs - nowTick) / 1000)
      : 0;
  const ttlPct = remainingTtl > 0 ? Math.min(100, (remainingTtl / ttlSeconds) * 100) : 0;

  const isHit = lastResult?.cacheHit ?? false;

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
          <Globe2 className="w-4 h-4 text-purple-500" />
          Mô phỏng trực quan: Tra cứu DNS & Đếm ngược TTL Cache
        </div>
        <span className="font-mono-ui text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--accent-lavender-soft)] border border-[var(--accent-lavender)]">
          Bấm &quot;Tra cứu IP&quot; 2 lần để thấy Cache HIT ⚡
        </span>
      </div>

      {/* Controls */}
      <div className="grid sm:grid-cols-3 gap-3">
        <div>
          <label className="block font-mono-ui text-[11px] text-[var(--ink-muted)] mb-1">
            Tên miền cần tra cứu
          </label>
          <select
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            className="w-full px-3 py-1.5 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] text-xs font-mono-ui text-[var(--ink-primary)]"
          >
            {Object.keys(DNS_RECORDS).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-mono-ui text-[11px] text-[var(--ink-muted)] mb-1">
            TTL Cache: <strong>{ttlSeconds} giây</strong>
          </label>
          <input
            type="range"
            min={5}
            max={60}
            step={5}
            value={ttlSeconds}
            onChange={(e) => setTtlSeconds(Number(e.target.value))}
            className="w-full accent-purple-500"
          />
        </div>

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={handleLookup}
            className="btn-framed flex-1 px-3 py-1.5 text-xs bg-[var(--accent-mint)]"
          >
            Tra cứu IP
          </button>
          <button
            type="button"
            onClick={() => {
              setCache({});
              setLastResult(null);
              setAnimStage(0);
            }}
            className="btn-framed px-2.5 py-1.5 text-xs bg-[var(--bg-surface)] inline-flex items-center gap-1"
            title="Xóa sạch DNS Cache"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Flush
          </button>
        </div>
      </div>

      {/* Cache toggle + Live TTL countdown bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono-ui">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={cacheEnabled}
            onChange={(e) => setCacheEnabled(e.target.checked)}
          />
          Bật DNS Cache
        </label>
        <div className="flex items-center gap-2 min-w-[200px]">
          <Zap className={`w-3.5 h-3.5 ${remainingTtl > 0 ? 'text-emerald-500' : 'text-[var(--ink-muted)]'}`} />
          <span className="text-[11px] text-[var(--ink-secondary)]">
            {remainingTtl > 0
              ? `Cache ${domain}: còn ${remainingTtl}s`
              : `Cache ${domain}: trống`}
          </span>
          <div className="w-24 h-2 rounded-full bg-[var(--bg-code)] overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${ttlPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Live 3D Isometric Visual Stage */}
      <div className="relative overflow-hidden rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--stage-bg)]">
        <svg viewBox="0 0 920 390" className="w-full h-auto block select-none">
          <defs>
            <pattern id="dns-sim-grid" width="56" height="32" patternUnits="userSpaceOnUse">
              <path d="M 0 16 L 28 0 L 56 16 L 28 32 Z" fill="none" stroke="var(--grid-line)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="920" height="390" fill="url(#dns-sim-grid)" opacity="0.85" />

          {/* Edges */}
          {/* Browser -> Cache */}
          <line
            x1="150"
            y1="175"
            x2="265"
            y2="98"
            stroke={isHit && animStage >= 1 ? '#22c55e' : 'var(--edge-line)'}
            strokeWidth={isHit && animStage >= 1 ? 3 : 1.6}
            strokeDasharray={isHit ? undefined : '5 4'}
          />
          {/* Browser -> Resolver */}
          <line
            x1="175"
            y1="210"
            x2="375"
            y2="210"
            stroke={!isHit && animStage >= 2 ? '#a855f7' : 'var(--edge-line)'}
            strokeWidth={!isHit && animStage >= 2 ? 3 : 1.8}
          />
          {/* Resolver -> Root */}
          <line
            x1="490"
            y1="185"
            x2="700"
            y2="88"
            stroke={!isHit && animStage >= 3 ? '#a855f7' : 'var(--edge-line)'}
            strokeWidth={!isHit && animStage >= 3 ? 3 : 1.6}
          />
          {/* Resolver -> TLD */}
          <line
            x1="495"
            y1="210"
            x2="700"
            y2="205"
            stroke={!isHit && animStage >= 4 ? '#a855f7' : 'var(--edge-line)'}
            strokeWidth={!isHit && animStage >= 4 ? 3 : 1.6}
          />
          {/* Resolver -> Auth NS */}
          <line
            x1="490"
            y1="235"
            x2="700"
            y2="318"
            stroke={!isHit && animStage >= 5 ? '#22c55e' : 'var(--edge-line)'}
            strokeWidth={!isHit && animStage >= 5 ? 3 : 1.6}
          />

          {/* 3D Isometric Nodes */}
          <IsometricNode
            id="sim-browser"
            kind="browser"
            label="Trình duyệt"
            sublabel={domain}
            x={120}
            y={205}
            visible
            highlighted={animStage >= 1}
            statusPill={lastResult && (isHit || animStage >= 5) ? `IP: ${lastResult.ip}` : undefined}
          />
          <IsometricNode
            id="sim-cache"
            kind="cache"
            label="OS Cache"
            sublabel={remainingTtl > 0 ? `TTL ${remainingTtl}s` : 'Trống'}
            x={305}
            y={75}
            visible
            highlighted={isHit && animStage >= 1}
            isActivePacketTarget={isHit && animStage >= 1}
            statusPill={isHit ? 'CACHE HIT (1 ms) ⚡' : lastResult ? 'MISS' : undefined}
          />
          <IsometricNode
            id="sim-resolver"
            kind="dns"
            label="ISP Resolver"
            sublabel="1.1.1.1"
            x={440}
            y={205}
            visible
            highlighted={!isHit && animStage >= 2}
            isActivePacketTarget={!isHit && animStage === 2}
          />
          <IsometricNode
            id="sim-root"
            kind="dns"
            label="Root (.)"
            sublabel="Tầng gốc"
            x={760}
            y={78}
            visible
            highlighted={!isHit && animStage === 3}
            isActivePacketTarget={!isHit && animStage === 3}
          />
          <IsometricNode
            id="sim-tld"
            kind="dns"
            label={rec.tld}
            sublabel="Quản lý đuôi"
            x={760}
            y={202}
            visible
            highlighted={!isHit && animStage === 4}
            isActivePacketTarget={!isHit && animStage === 4}
          />
          <IsometricNode
            id="sim-auth"
            kind="server"
            label="Auth NS"
            sublabel={rec.ns}
            x={760}
            y={322}
            visible
            highlighted={!isHit && animStage >= 5}
            isActivePacketTarget={!isHit && animStage >= 5}
            statusPill={!isHit && animStage >= 5 ? rec.ip : undefined}
          />
        </svg>
      </div>

      {/* Trace breakdown */}
      {lastResult && (
        <div className="space-y-2">
          <div
            className={`rounded-lg px-3.5 py-2 border text-xs font-mono-ui flex flex-wrap justify-between gap-2 ${
              lastResult.cacheHit
                ? 'bg-[var(--accent-mint-soft)] border-[var(--accent-mint)]'
                : 'bg-[var(--accent-peach-soft)] border-[var(--accent-peach)]'
            }`}
          >
            <span>
              <strong>{domain}</strong> → <strong>{lastResult.ip}</strong> (
              {lastResult.cacheHit ? 'CACHE HIT ⚡' : 'TRA CỨU ĐẦY ĐỦ'})
            </span>
            <span className="font-bold">Tổng: {lastResult.totalMs} ms</span>
          </div>
          <div className="space-y-1">
            {lastResult.trace.map((t, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono-ui"
              >
                <span>
                  <strong className="text-[var(--ink-primary)]">{t.actor}:</strong>{' '}
                  <span className="text-[var(--ink-secondary)]">{t.action}</span>
                </span>
                <span className="text-[var(--ink-muted)] shrink-0">+{t.ms} ms</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
