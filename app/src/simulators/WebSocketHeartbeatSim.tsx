import { useEffect, useRef, useState } from 'react';
import { Activity, RotateCcw, Wifi, WifiOff } from 'lucide-react';

/** Exponential backoff with full jitter: random(0..min(cap, base * 2^attempt)). */
export function nextBackoffMs(
  attempt: number,
  base: number,
  cap: number,
  jitterFn: () => number = Math.random,
): number {
  const exp = Math.min(cap, base * Math.pow(2, Math.max(0, attempt)));
  const j = Math.min(1, Math.max(0, jitterFn()));
  return Math.round(exp * j);
}

type Conn = 'open' | 'closed';
interface LogItem {
  id: number;
  text: string;
  tone: 'ok' | 'bad' | 'info';
}

const BASE = 500;
const CAP = 8000;

export function WebSocketHeartbeatSim() {
  const [net, setNet] = useState(true);
  const [conn, setConn] = useState<Conn>('open');
  const [attempt, setAttempt] = useState(0);
  const [useJitter, setUseJitter] = useState(true);
  const [nextDelay, setNextDelay] = useState<number | null>(null);
  const [log, setLog] = useState<LogItem[]>([]);
  const netRef = useRef(true);
  const idRef = useRef(0);

  const push = (text: string, tone: LogItem['tone']) => {
    idRef.current += 1;
    const id = idRef.current;
    setLog((l) => [{ id, text, tone }, ...l].slice(0, 12));
  };

  // Heartbeat: ping every 2s while connected
  useEffect(() => {
    if (conn !== 'open') return;
    const t = window.setInterval(() => {
      if (netRef.current) {
        push('ping → pong ✓ (kết nối còn sống)', 'ok');
      } else {
        push('ping → KHÔNG có pong trong timeout → coi như đứt, đóng socket', 'bad');
        setConn('closed');
        setAttempt(0);
      }
    }, 2000);
    return () => window.clearInterval(t);
  }, [conn]);

  // Reconnect with backoff
  useEffect(() => {
    if (conn !== 'closed') return;
    const delay = nextBackoffMs(attempt, BASE, CAP, useJitter ? Math.random : () => 1);
    setNextDelay(delay);
    const t = window.setTimeout(() => {
      if (netRef.current) {
        push(`Thử lại #${attempt + 1} sau ${delay}ms → thành công, reset backoff`, 'ok');
        setConn('open');
        setAttempt(0);
        setNextDelay(null);
      } else {
        push(`Thử lại #${attempt + 1} sau ${delay}ms → thất bại`, 'bad');
        setAttempt((a) => a + 1);
      }
    }, delay);
    return () => window.clearTimeout(t);
  }, [conn, attempt, useJitter]);

  const toggleNet = () => {
    const next = !netRef.current;
    netRef.current = next;
    setNet(next);
    push(next ? 'Mạng đã có lại' : 'Mạng bị ngắt (rút cáp / vào hầm)', 'info');
  };

  const reset = () => {
    netRef.current = true;
    setNet(true);
    setConn('open');
    setAttempt(0);
    setNextDelay(null);
    setLog([]);
  };

  const timeline = Array.from({ length: 7 }).map((_, i) => ({
    i,
    max: Math.min(CAP, BASE * Math.pow(2, i)),
  }));

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] flex items-center gap-2">
          <Activity className="w-4 h-4 text-[var(--text-link)]" />
          Mô phỏng: WebSocket Heartbeat + Reconnect Backoff
        </div>
        <button
          type="button"
          onClick={reset}
          className="px-2 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-mono-ui text-[var(--ink-secondary)] cursor-pointer inline-flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Đặt lại
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3 font-mono-ui text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[var(--ink-primary)]">Trạng thái socket</span>
            <span
              className={`font-bold ${conn === 'open' ? 'text-[var(--text-success)]' : 'text-[var(--text-danger)]'}`}
            >
              {conn === 'open' ? 'OPEN' : `RECONNECTING (lần ${attempt + 1})`}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--ink-secondary)]">Mạng</span>
            <span className={net ? 'text-[var(--text-success)]' : 'text-[var(--text-danger)]'}>
              {net ? 'Online' : 'Offline'}
            </span>
          </div>
          {nextDelay !== null && (
            <div className="text-[var(--ink-secondary)]">Lần thử kế tiếp sau: {nextDelay}ms</div>
          )}
          <button
            type="button"
            onClick={toggleNet}
            className="w-full btn-framed px-3 py-2 text-xs bg-[var(--accent-blue)] text-[var(--ink-primary)] font-bold inline-flex items-center justify-center gap-1.5"
          >
            {net ? <WifiOff className="w-4 h-4" /> : <Wifi className="w-4 h-4" />}
            {net ? 'Ngắt mạng' : 'Bật lại mạng'}
          </button>
          <label className="flex items-center gap-2 text-[var(--ink-secondary)] cursor-pointer">
            <input type="checkbox" checked={useJitter} onChange={(e) => setUseJitter(e.target.checked)} />
            Bật jitter (tránh “thundering herd”)
          </label>
        </div>

        <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2 font-mono-ui text-xs">
          <div className="font-bold text-[var(--ink-primary)]">Trần delay mỗi lần thử (base 500ms, cap 8s)</div>
          {timeline.map((t) => (
            <div key={t.i} className="flex items-center gap-2">
              <span className="w-6 text-[var(--ink-muted)]">#{t.i + 1}</span>
              <div className="flex-1 h-3 rounded bg-[var(--bg-elevated)] overflow-hidden">
                <div
                  className={`h-full ${t.i === attempt && conn === 'closed' ? 'bg-[var(--accent-rose)]' : 'bg-[var(--accent-blue)]'}`}
                  style={{ width: `${(t.max / CAP) * 100}%` }}
                />
              </div>
              <span className="w-14 text-right text-[var(--ink-secondary)]">{t.max}ms</span>
            </div>
          ))}
        </div>
      </div>

      <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono-ui text-xs space-y-1 min-h-[6rem]">
        {log.length === 0 && <div className="text-[var(--ink-muted)]">Nhật ký sẽ hiện ở đây… hãy ngắt mạng!</div>}
        {log.map((l) => (
          <div
            key={l.id}
            className={
              l.tone === 'ok'
                ? 'text-[var(--text-success)]'
                : l.tone === 'bad'
                  ? 'text-[var(--text-danger)]'
                  : 'text-[var(--ink-secondary)]'
            }
          >
            {l.text}
          </div>
        ))}
      </div>
    </div>
  );
}
