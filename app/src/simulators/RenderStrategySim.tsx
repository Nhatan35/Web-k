import { useState } from 'react';
import { Gauge } from 'lucide-react';

export type RenderStrategy = 'csr' | 'ssr' | 'ssg';

export interface RenderTimingInput {
  networkRttMs: number;
  dbQueryMs: number;
  jsBundleKb: number;
}

export interface StrategyMetrics {
  strategy: RenderStrategy;
  label: string;
  ttfbMs: number;
  fcpMs: number;
  ttiMs: number;
  seoReady: string;
  freshness: string;
}

export function computeTimings(input: RenderTimingInput): StrategyMetrics[] {
  const { networkRttMs, dbQueryMs, jsBundleKb } = input;
  const jsDownloadParseMs = Math.round(jsBundleKb * 1.4);

  // CSR: fast empty HTML shell -> must download JS -> then fetch API (RTT + DB) -> paint
  const csrTtfb = networkRttMs + 25;
  const csrFcp = csrTtfb + jsDownloadParseMs + networkRttMs + dbQueryMs;
  const csrTti = csrFcp + 60;

  // SSR: server queries DB + renders HTML -> TTFB slower, but FCP immediately after HTML arrives, then Hydration
  const ssrTtfb = networkRttMs + dbQueryMs + 45;
  const ssrFcp = ssrTtfb + 40;
  const ssrTti = ssrFcp + Math.round(jsDownloadParseMs * 0.85);

  // SSG: CDN Edge static HTML -> ultra-fast TTFB & FCP, hydration still needs JS
  const ssgTtfb = Math.max(15, Math.round(networkRttMs * 0.45) + 10);
  const ssgFcp = ssgTtfb + 25;
  const ssgTti = ssgFcp + Math.round(jsDownloadParseMs * 0.75);

  return [
    {
      strategy: 'csr',
      label: 'CSR (React SPA)',
      ttfbMs: csrTtfb,
      fcpMs: csrFcp,
      ttiMs: csrTti,
      seoReady: 'Kém (HTML rỗng lúc đầu)',
      freshness: 'Luôn mới nhất (gọi API trực tiếp)',
    },
    {
      strategy: 'ssr',
      label: 'SSR (Next.js / Nuxt)',
      ttfbMs: ssrTtfb,
      fcpMs: ssrFcp,
      ttiMs: ssrTti,
      seoReady: 'Tốt (HTML đủ nội dung)',
      freshness: 'Luôn mới mỗi lượt tải',
    },
    {
      strategy: 'ssg',
      label: 'SSG / CDN Static',
      ttfbMs: ssgTtfb,
      fcpMs: ssgFcp,
      ttiMs: ssgTti,
      seoReady: 'Xuất sắc (HTML có sẵn tại Edge)',
      freshness: 'Cập nhật khi Build / ISR',
    },
  ];
}

export function RenderStrategySim() {
  const [networkRttMs, setNetworkRttMs] = useState(80);
  const [dbQueryMs, setDbQueryMs] = useState(160);
  const [jsBundleKb, setJsBundleKb] = useState(250);

  const rows = computeTimings({ networkRttMs, dbQueryMs, jsBundleKb });
  const maxMs = Math.max(...rows.map((r) => r.ttiMs), 400);

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] flex items-center gap-2">
        <Gauge className="w-4 h-4 text-[var(--text-link)]" />
        Mô phỏng: So sánh thời gian tải CSR vs SSR vs SSG (TTFB · FCP · TTI)
      </div>

      {/* Sliders */}
      <div className="grid sm:grid-cols-3 gap-3 text-xs font-mono-ui">
        <label className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1.5">
          <div className="flex justify-between">
            <span className="text-[var(--ink-muted)]">Mạng RTT</span>
            <strong>{networkRttMs} ms</strong>
          </div>
          <input
            type="range"
            min={20}
            max={300}
            step={20}
            value={networkRttMs}
            onChange={(e) => setNetworkRttMs(Number(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1.5">
          <div className="flex justify-between">
            <span className="text-[var(--ink-muted)]">Truy vấn DB</span>
            <strong>{dbQueryMs} ms</strong>
          </div>
          <input
            type="range"
            min={20}
            max={500}
            step={20}
            value={dbQueryMs}
            onChange={(e) => setDbQueryMs(Number(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1.5">
          <div className="flex justify-between">
            <span className="text-[var(--ink-muted)]">JS Bundle</span>
            <strong>{jsBundleKb} KB</strong>
          </div>
          <input
            type="range"
            min={50}
            max={600}
            step={50}
            value={jsBundleKb}
            onChange={(e) => setJsBundleKb(Number(e.target.value))}
            className="w-full"
          />
        </label>
      </div>

      {/* Timeline bars */}
      <div className="space-y-3">
        {rows.map((r) => {
          const ttfbPct = Math.round((r.ttfbMs / maxMs) * 100);
          const fcpPct = Math.round((r.fcpMs / maxMs) * 100);
          const ttiPct = Math.round((r.ttiMs / maxMs) * 100);
          return (
            <div
              key={r.strategy}
              className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-ui">
                <strong className="text-[var(--ink-primary)]">{r.label}</strong>
                <div className="flex flex-wrap gap-3 text-[11px]">
                  <span>TTFB: <strong>{r.ttfbMs}ms</strong></span>
                  <span>Thấy nội dung (FCP): <strong className="text-[var(--text-success)]">{r.fcpMs}ms</strong></span>
                  <span>Bấm được (TTI): <strong>{r.ttiMs}ms</strong></span>
                </div>
              </div>
              <div className="h-4 w-full rounded-full bg-[var(--bg-code)] overflow-hidden relative border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-[var(--accent-blue)] absolute left-0 top-0 opacity-45"
                  style={{ width: `${ttiPct}%` }}
                  title={`TTI ${r.ttiMs}ms`}
                />
                <div
                  className="h-full bg-[var(--accent-mint)] absolute left-0 top-0"
                  style={{ width: `${fcpPct}%` }}
                  title={`FCP ${r.fcpMs}ms`}
                />
                <div
                  className="h-full bg-[var(--accent-peach)] absolute left-0 top-0"
                  style={{ width: `${ttfbPct}%` }}
                  title={`TTFB ${r.ttfbMs}ms`}
                />
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-[11px] text-[var(--ink-secondary)]">
                <span>SEO: {r.seoReady}</span>
                <span>Độ tươi dữ liệu: {r.freshness}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-4 text-[11px] font-mono-ui text-[var(--ink-muted)]">
        <span>🟧 TTFB (byte đầu tiên)</span>
        <span>🟩 FCP (người dùng thấy chữ/ảnh)</span>
        <span>🟦 TTI (Hydration xong, bấm được nút)</span>
      </div>
    </div>
  );
}
