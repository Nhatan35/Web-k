import { useEffect, useState } from 'react';
import { Gauge, RotateCcw, ShieldAlert, ShieldCheck, Zap } from 'lucide-react';

export interface BucketState {
  tokens: number;
  capacity: number;
}

export function consumeToken(state: BucketState): {
  allowed: boolean;
  status: 200 | 429;
  next: BucketState;
} {
  if (state.tokens >= 1) {
    return {
      allowed: true,
      status: 200,
      next: { ...state, tokens: state.tokens - 1 },
    };
  }
  return {
    allowed: false,
    status: 429,
    next: state,
  };
}

export function refillToken(state: BucketState, amount = 1): BucketState {
  return {
    ...state,
    tokens: Math.min(state.capacity, state.tokens + amount),
  };
}

export function RateLimiterSim() {
  const capacity = 5;
  const [bucket, setBucket] = useState<BucketState>({ tokens: capacity, capacity });
  const [okCount, setOkCount] = useState(0);
  const [blockedCount, setBlockedCount] = useState(0);
  const [lastStatus, setLastStatus] = useState<200 | 429 | null>(null);

  // Automatic refill: +1 token every 1.2s
  useEffect(() => {
    const timer = window.setInterval(() => {
      setBucket((prev) => refillToken(prev, 1));
    }, 1200);
    return () => window.clearInterval(timer);
  }, []);

  const fireRequest = () => {
    const res = consumeToken(bucket);
    setBucket(res.next);
    setLastStatus(res.status);
    if (res.allowed) {
      setOkCount((c) => c + 1);
    } else {
      setBlockedCount((c) => c + 1);
    }
  };

  const reset = () => {
    setBucket({ tokens: capacity, capacity });
    setOkCount(0);
    setBlockedCount(0);
    setLastStatus(null);
  };

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] flex items-center gap-2">
          <Gauge className="w-4 h-4 text-[var(--text-link)]" />
          Mô phỏng: Token Bucket Rate Limiter (5 thẻ / hồi +1 thẻ mỗi 1.2s)
        </div>
        <button
          type="button"
          onClick={reset}
          className="px-2 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-mono-ui text-[var(--ink-secondary)] cursor-pointer inline-flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Đầy xô lại
        </button>
      </div>

      {/* Visual Token Bucket */}
      <div className="grid sm:grid-cols-2 gap-4 items-center">
        <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center justify-between font-mono-ui text-xs">
            <span className="font-bold text-[var(--ink-primary)]">Xô Token hiện có:</span>
            <span className="font-bold text-[var(--text-link)]">
              {bucket.tokens} / {bucket.capacity} thẻ
            </span>
          </div>
          <div className="flex items-center gap-2 h-14 px-3 rounded-xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]">
            {Array.from({ length: capacity }).map((_, i) => {
              const filled = i < bucket.tokens;
              return (
                <div
                  key={i}
                  className={`flex-1 h-8 rounded-lg border transition-all flex items-center justify-center font-mono-ui text-xs font-bold ${
                    filled
                      ? 'bg-[var(--accent-mint)] border-[var(--border-strong)] text-[var(--ink-primary)] scale-100'
                      : 'bg-transparent border-[var(--border-subtle)] text-[var(--ink-muted)] opacity-35 scale-95'
                  }`}
                >
                  {filled ? '🪙' : '·'}
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={fireRequest}
            className="w-full btn-framed px-3 py-2 text-xs bg-[var(--accent-blue)] text-[var(--ink-primary)] font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Zap className="w-4 h-4" />
            Bấm liên tục để gửi API Request!
          </button>
        </div>

        <div className="space-y-2.5 font-mono-ui text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div className="p-3 rounded-xl bg-[var(--accent-mint-soft)] border border-emerald-600/40 text-center">
              <div className="text-[10px] text-[var(--ink-muted)]">200 OK</div>
              <div className="text-xl font-bold text-[var(--text-success)]">{okCount}</div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--accent-rose-soft)] border border-rose-600/40 text-center">
              <div className="text-[10px] text-[var(--ink-muted)]">429 Bị chặn</div>
              <div className="text-xl font-bold text-[var(--text-danger)]">{blockedCount}</div>
            </div>
          </div>

          {lastStatus && (
            <div
              className={`p-3 rounded-xl border flex items-start gap-2 ${
                lastStatus === 200
                  ? 'bg-[var(--accent-mint-soft)] border-emerald-600 text-[var(--text-success)]'
                  : 'bg-[var(--accent-rose-soft)] border-rose-600 text-[var(--text-danger)]'
              }`}
            >
              {lastStatus === 200 ? (
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>
                {lastStatus === 200
                  ? '200 OK — Lấy 1 thẻ từ xô và xử lý bình thường.'
                  : '429 Too Many Requests — Hết thẻ! Header trả về: Retry-After: 2'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
