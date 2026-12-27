import { useMemo, useState } from 'react';
import { Gauge } from 'lucide-react';

export type ServerRegion = 'vn' | 'sg' | 'us';

export interface WaterfallResult {
  dnsMs: number;
  tcpMs: number;
  tlsMs: number;
  ttfbMs: number;
  downloadMs: number;
  totalMs: number;
  bottleneck: string;
}

const REGION_RTT: Record<ServerRegion, { label: string; rtt: number; dns: number }> = {
  vn: { label: 'Hà Nội / HCM (12 ms RTT)', rtt: 12, dns: 8 },
  sg: { label: 'Singapore (38 ms RTT)', rtt: 38, dns: 18 },
  us: { label: 'Mỹ West Coast (185 ms RTT)', rtt: 185, dns: 42 },
};

export function computeWaterfallTiming(opts: {
  region: ServerRegion;
  dnsCached: boolean;
  tls13: boolean;
  backendMs: number;
  payloadKb: number;
  bandwidthMbps: number;
}): WaterfallResult {
  const r = REGION_RTT[opts.region];
  const dnsMs = opts.dnsCached ? 1 : r.dns;
  const tcpMs = r.rtt;
  const tlsMs = opts.tls13 ? r.rtt : r.rtt * 2;
  const ttfbMs = r.rtt + opts.backendMs;
  const downloadMs = Math.max(2, Math.round(((opts.payloadKb * 8) / (opts.bandwidthMbps * 1000)) * 1000));
  const totalMs = dnsMs + tcpMs + tlsMs + ttfbMs + downloadMs;

  const phases = [
    { name: 'DNS Lookup', ms: dnsMs },
    { name: 'TCP + TLS Handshake (do khoảng cách địa lý)', ms: tcpMs + tlsMs },
    { name: 'Waiting / TTFB (Backend + Database)', ms: ttfbMs },
    { name: 'Content Download (Payload nặng / Mạng yếu)', ms: downloadMs },
  ];
  phases.sort((a, b) => b.ms - a.ms);
  return {
    dnsMs,
    tcpMs,
    tlsMs,
    ttfbMs,
    downloadMs,
    totalMs,
    bottleneck: phases[0].name,
  };
}

export function WaterfallLatencySim() {
  const [region, setRegion] = useState<ServerRegion>('sg');
  const [dnsCached, setDnsCached] = useState(false);
  const [tls13, setTls13] = useState(true);
  const [backendMs, setBackendMs] = useState(140);
  const [payloadKb, setPayloadKb] = useState(240);
  const [bandwidthMbps, setBandwidthMbps] = useState(12);

  const res = useMemo(
    () =>
      computeWaterfallTiming({
        region,
        dnsCached,
        tls13,
        backendMs,
        payloadKb,
        bandwidthMbps,
      }),
    [region, dnsCached, tls13, backendMs, payloadKb, bandwidthMbps]
  );

  const segments = [
    { label: 'DNS', ms: res.dnsMs, color: '#14b8a6' },
    { label: 'TCP', ms: res.tcpMs, color: '#f59e0b' },
    { label: tls13 ? 'TLS 1.3' : 'TLS 1.2', ms: res.tlsMs, color: '#a855f7' },
    { label: 'TTFB (Server)', ms: res.ttfbMs, color: '#22c55e' },
    { label: 'Download', ms: res.downloadMs, color: '#3b82f6' },
  ];

  let offset = 0;

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
          <Gauge className="w-4 h-4 text-[var(--text-link)]" />
          Mô phỏng: DevTools Waterfall &amp; Latency Budget (6 pha thời gian)
        </div>
        <span className="font-mono-ui text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--accent-mint-soft)] border border-[var(--accent-mint)] text-[var(--ink-primary)]">
          Tổng thời gian: {res.totalMs} ms
        </span>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 text-xs">
        <div className="space-y-2 p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
          <div className="font-mono-ui font-bold text-[var(--ink-muted)] uppercase text-[10px]">
            Vị trí máy chủ &amp; Giao thức
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['vn', 'sg', 'us'] as ServerRegion[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRegion(r)}
                className={`px-2.5 py-1 rounded-lg border font-mono-ui cursor-pointer transition ${
                  region === r
                    ? 'bg-[var(--accent-mint)] border-[var(--border-strong)] font-bold text-[var(--ink-primary)]'
                    : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
                }`}
              >
                {REGION_RTT[r].label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 pt-1">
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--ink-primary)]">
              <input
                type="checkbox"
                checked={dnsCached}
                onChange={(e) => setDnsCached(e.target.checked)}
              />
              DNS Cache HIT (1 ms)
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--ink-primary)]">
              <input
                type="checkbox"
                checked={tls13}
                onChange={(e) => setTls13(e.target.checked)}
              />
              TLS 1.3 (1-RTT thay vì 2-RTT)
            </label>
          </div>
        </div>

        <div className="space-y-2 p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
          <label className="block">
            <span className="font-mono-ui text-[var(--ink-secondary)]">
              Xử lý Backend + DB: <strong className="text-[var(--ink-primary)]">{backendMs} ms</strong>
            </span>
            <input
              type="range"
              min={15}
              max={1200}
              step={15}
              value={backendMs}
              onChange={(e) => setBackendMs(Number(e.target.value))}
              className="w-full mt-1"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="font-mono-ui text-[var(--ink-secondary)]">
                Payload: <strong className="text-[var(--ink-primary)]">{payloadKb} KB</strong>
              </span>
              <input
                type="range"
                min={20}
                max={2000}
                step={20}
                value={payloadKb}
                onChange={(e) => setPayloadKb(Number(e.target.value))}
                className="w-full mt-1"
              />
            </label>
            <label className="block">
              <span className="font-mono-ui text-[var(--ink-secondary)]">
                Mạng: <strong className="text-[var(--ink-primary)]">{bandwidthMbps} Mbps</strong>
              </span>
              <input
                type="range"
                min={2}
                max={100}
                step={2}
                value={bandwidthMbps}
                onChange={(e) => setBandwidthMbps(Number(e.target.value))}
                className="w-full mt-1"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Waterfall bars */}
      <div className="rounded-xl p-3.5 bg-[var(--bg-code)] border border-[var(--border-subtle)] space-y-2 font-mono-ui text-xs">
        {segments.map((seg) => {
          const leftPct = (offset / res.totalMs) * 100;
          const widthPct = Math.max(2, (seg.ms / res.totalMs) * 100);
          offset += seg.ms;
          return (
            <div key={seg.label} className="grid grid-cols-[95px_1fr_58px] items-center gap-2">
              <span className="text-[var(--ink-secondary)] truncate">{seg.label}</span>
              <div className="h-4 rounded bg-[var(--bg-surface)] relative overflow-hidden">
                <div
                  className="h-full rounded transition-all duration-200"
                  style={{
                    marginLeft: `${leftPct}%`,
                    width: `${widthPct}%`,
                    backgroundColor: seg.color,
                  }}
                />
              </div>
              <span className="text-right font-bold text-[var(--ink-primary)]">{seg.ms} ms</span>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl p-3 bg-[var(--accent-blue-soft)] border border-[var(--accent-blue)] text-xs sm:text-sm text-[var(--ink-primary)]">
        <strong className="font-mono-ui">Nút thắt cổ chai lớn nhất hiện tại: </strong>
        {res.bottleneck}
      </div>
    </div>
  );
}
