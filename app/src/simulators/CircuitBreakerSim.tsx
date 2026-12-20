import { useEffect, useState } from 'react';
import { RotateCcw, Send, Zap } from 'lucide-react';

export type BreakerStatus = 'closed' | 'open' | 'half-open';

export interface BreakerState {
  status: BreakerStatus;
  failures: number;
  openedAt: number;
}

export interface BreakerConfig {
  failureThreshold: number;
  cooldownMs: number;
}

export type BreakerEvent = 'success' | 'failure' | 'tick';

export const DEFAULT_BREAKER: BreakerConfig = { failureThreshold: 3, cooldownMs: 5000 };

export function initialBreaker(): BreakerState {
  return { status: 'closed', failures: 0, openedAt: 0 };
}

export function nextBreakerState(
  state: BreakerState,
  event: BreakerEvent,
  now: number,
  cfg: BreakerConfig = DEFAULT_BREAKER,
): BreakerState {
  switch (state.status) {
    case 'closed':
      if (event === 'failure') {
        const failures = state.failures + 1;
        return failures >= cfg.failureThreshold
          ? { status: 'open', failures, openedAt: now }
          : { ...state, failures };
      }
      if (event === 'success') return { ...state, failures: 0 };
      return state;
    case 'open':
      if (event === 'tick' && now - state.openedAt >= cfg.cooldownMs) {
        return { ...state, status: 'half-open' };
      }
      return state;
    case 'half-open':
      if (event === 'success') return { status: 'closed', failures: 0, openedAt: 0 };
      if (event === 'failure') return { status: 'open', failures: state.failures, openedAt: now };
      return state;
  }
}

const COLORS: Record<BreakerStatus, string> = {
  closed: 'bg-[var(--accent-mint-soft)] border-emerald-600 text-[var(--text-success)]',
  open: 'bg-[var(--accent-rose-soft)] border-rose-600 text-[var(--text-danger)]',
  'half-open': 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--ink-primary)]',
};

export function CircuitBreakerSim() {
  const [state, setState] = useState<BreakerState>(initialBreaker);
  const [serviceDown, setServiceDown] = useState(true);
  const [log, setLog] = useState<string[]>([]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = window.setInterval(() => {
      const n = Date.now();
      setNow(n);
      setState((s) => {
        const next = nextBreakerState(s, 'tick', n);
        if (next.status !== s.status) {
          setLog((l) => ['Hết thời gian chờ → HALF-OPEN: cho 1 request thử nghiệm', ...l].slice(0, 8));
        }
        return next;
      });
    }, 300);
    return () => window.clearInterval(t);
  }, []);

  const send = () => {
    const n = Date.now();
    if (state.status === 'open') {
      setLog((l) => ['⚡ Fail-fast: breaker OPEN, không gọi service (503 ngay lập tức)', ...l].slice(0, 8));
      return;
    }
    const event: BreakerEvent = serviceDown ? 'failure' : 'success';
    const next = nextBreakerState(state, event, n);
    setLog((l) =>
      [
        `${serviceDown ? '✗ Service lỗi/timeout' : '✓ Service OK'} → ${state.status.toUpperCase()} → ${next.status.toUpperCase()}`,
        ...l,
      ].slice(0, 8),
    );
    setState(next);
  };

  const remaining =
    state.status === 'open' ? Math.max(0, DEFAULT_BREAKER.cooldownMs - (now - state.openedAt)) : 0;

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] flex items-center gap-2">
          <Zap className="w-4 h-4 text-[var(--text-link)]" />
          Mô phỏng: Circuit Breaker (ngưỡng 3 lỗi, chờ 5s)
        </div>
        <button
          type="button"
          onClick={() => {
            setState(initialBreaker());
            setLog([]);
          }}
          className="px-2 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-mono-ui text-[var(--ink-secondary)] cursor-pointer inline-flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Đặt lại
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 font-mono-ui text-xs text-center">
        {(['closed', 'open', 'half-open'] as BreakerStatus[]).map((s) => (
          <div
            key={s}
            className={`p-3 rounded-xl border-2 font-bold uppercase ${
              state.status === s ? COLORS[s] : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-muted)] opacity-50'
            }`}
          >
            {s}
          </div>
        ))}
      </div>

      <div className="font-mono-ui text-xs text-[var(--ink-secondary)] space-y-1">
        <div>
          Số lỗi liên tiếp: <b>{state.failures}</b> / {DEFAULT_BREAKER.failureThreshold}
        </div>
        {state.status === 'open' && <div>Còn {(remaining / 1000).toFixed(1)}s nữa sang HALF-OPEN</div>}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={send}
          className="btn-framed px-3 py-2 text-xs bg-[var(--accent-blue)] text-[var(--ink-primary)] font-bold inline-flex items-center gap-1.5"
        >
          <Send className="w-4 h-4" />
          Gửi request
        </button>
        <label className="flex items-center gap-2 font-mono-ui text-xs text-[var(--ink-secondary)] cursor-pointer">
          <input type="checkbox" checked={serviceDown} onChange={(e) => setServiceDown(e.target.checked)} />
          Service downstream đang lỗi
        </label>
      </div>

      <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono-ui text-xs space-y-1 min-h-[5rem]">
        {log.length === 0 && <div className="text-[var(--ink-muted)]">Bấm “Gửi request” vài lần khi service lỗi…</div>}
        {log.map((l, i) => (
          <div key={i} className="text-[var(--ink-secondary)]">
            {l}
          </div>
        ))}
      </div>
    </div>
  );
}
