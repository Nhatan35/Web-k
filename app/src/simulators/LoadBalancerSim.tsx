import { useState } from 'react';
import { Activity, HeartPulse, Power, RotateCcw, Send } from 'lucide-react';

export interface LbServer {
  id: string;
  name: string;
  healthy: boolean;
  activeConns: number;
  handledTotal: number;
}

export type LbAlgorithm = 'round-robin' | 'least-connections';

export function routeLbRequest(
  servers: LbServer[],
  algorithm: LbAlgorithm,
  rrPointer: number,
): { targetId: string | null; nextPointer: number } {
  const healthy = servers.filter((s) => s.healthy);
  if (healthy.length === 0) {
    return { targetId: null, nextPointer: rrPointer };
  }

  if (algorithm === 'least-connections') {
    const sorted = [...healthy].sort(
      (a, b) => a.activeConns - b.activeConns || a.handledTotal - b.handledTotal,
    );
    return { targetId: sorted[0].id, nextPointer: rrPointer };
  }

  // Round-robin over healthy nodes
  const idx = rrPointer % healthy.length;
  return { targetId: healthy[idx].id, nextPointer: (idx + 1) % healthy.length };
}

const INITIAL_SERVERS: LbServer[] = [
  { id: 'app-1', name: 'App Server #1', healthy: true, activeConns: 2, handledTotal: 0 },
  { id: 'app-2', name: 'App Server #2', healthy: true, activeConns: 0, handledTotal: 0 },
  { id: 'app-3', name: 'App Server #3', healthy: true, activeConns: 4, handledTotal: 0 },
];

export function LoadBalancerSim() {
  const [algorithm, setAlgorithm] = useState<LbAlgorithm>('round-robin');
  const [servers, setServers] = useState<LbServer[]>(INITIAL_SERVERS);
  const [rrPointer, setRrPointer] = useState(0);
  const [lastTarget, setLastTarget] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([
    'Sẵn sàng! Thử tắt 1 Server (giả lập chết máy) hoặc đổi thuật toán rồi bấm Gửi Request.',
  ]);

  const sendRequests = (count: number) => {
    let curServers = servers.map((s) => ({ ...s }));
    let curPtr = rrPointer;
    let latest: string | null = null;
    const newLogs: string[] = [];

    for (let i = 0; i < count; i++) {
      const { targetId, nextPointer } = routeLbRequest(curServers, algorithm, curPtr);
      curPtr = nextPointer;
      latest = targetId;

      if (!targetId) {
        newLogs.push('✗ 503 Service Unavailable — Tất cả Server đều DOWN!');
      } else {
        const srv = curServers.find((s) => s.id === targetId)!;
        srv.handledTotal += 1;
        srv.activeConns += 1;
        newLogs.push(
          `→ [${algorithm === 'round-robin' ? 'Round-Robin' : 'Least-Conn'}] Chuyển vào ${srv.name} (đang giữ ${srv.activeConns} kết nối)`,
        );
      }
    }

    setServers(curServers);
    setRrPointer(curPtr);
    setLastTarget(latest);
    setLogs((prev) => [...newLogs.reverse(), ...prev].slice(0, 6));
  };

  const toggleHealth = (id: string) => {
    setServers((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, healthy: !s.healthy, activeConns: !s.healthy ? 0 : s.activeConns }
          : s,
      ),
    );
    const target = servers.find((s) => s.id === id);
    if (target) {
      setLogs((prev) =>
        [
          target.healthy
            ? `⚠ Health Check phát hiện ${target.name} CHẾT → Gỡ khỏi vòng xoay LB!`
            : `✓ Health Check thấy ${target.name} hồi sinh → Đưa lại vào vòng xoay.`,
          ...prev,
        ].slice(0, 6),
      );
    }
  };

  const finishActiveConn = (id: string) => {
    setServers((prev) =>
      prev.map((s) => (s.id === id ? { ...s, activeConns: Math.max(0, s.activeConns - 1) } : s)),
    );
  };

  const reset = () => {
    setServers(INITIAL_SERVERS);
    setRrPointer(0);
    setLastTarget(null);
    setLogs(['Đã đặt lại 3 Server về trạng thái ban đầu.']);
  };

  const healthyCount = servers.filter((s) => s.healthy).length;

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] flex items-center gap-2">
          <Activity className="w-4 h-4 text-[var(--text-link)]" />
          Mô phỏng: Load Balancer + Health Check (3 App Servers)
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAlgorithm('round-robin')}
            className={`px-2.5 py-1 rounded-lg border font-mono-ui text-[11px] cursor-pointer ${
              algorithm === 'round-robin'
                ? 'bg-[var(--accent-blue)] border-[var(--border-strong)] font-bold text-[var(--ink-primary)]'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
            }`}
          >
            Round-Robin
          </button>
          <button
            type="button"
            onClick={() => setAlgorithm('least-connections')}
            className={`px-2.5 py-1 rounded-lg border font-mono-ui text-[11px] cursor-pointer ${
              algorithm === 'least-connections'
                ? 'bg-[var(--accent-lavender)] border-[var(--border-strong)] font-bold text-[var(--ink-primary)]'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
            }`}
          >
            Least Connections
          </button>
          <button
            type="button"
            onClick={reset}
            className="px-2 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
            title="Đặt lại"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
        <div className="text-xs font-mono-ui text-[var(--ink-secondary)]">
          Trạng thái cụm:{' '}
          <strong className={healthyCount > 0 ? 'text-[var(--text-success)]' : 'text-[var(--text-danger)]'}>
            {healthyCount}/3 Server Healthy
          </strong>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => sendRequests(1)}
            className="btn-framed px-3 py-1.5 text-xs bg-[var(--accent-mint)] text-[var(--ink-primary)] inline-flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            Gửi 1 Request
          </button>
          <button
            type="button"
            onClick={() => sendRequests(5)}
            className="btn-framed px-3 py-1.5 text-xs bg-[var(--accent-blue)] text-[var(--ink-primary)]"
          >
            Bắn 5 Requests
          </button>
        </div>
      </div>

      {/* 3 Server Cards */}
      <div className="grid sm:grid-cols-3 gap-3">
        {servers.map((srv) => {
          const isHighlighted = lastTarget === srv.id;
          return (
            <div
              key={srv.id}
              className={`rounded-xl p-3.5 border-2 transition-all space-y-2.5 ${
                !srv.healthy
                  ? 'bg-[var(--accent-rose-soft)] border-rose-500/70 opacity-85'
                  : isHighlighted
                    ? 'bg-[var(--accent-mint-soft)] border-[var(--border-strong)] shadow-md scale-[1.01]'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono-ui text-xs font-bold text-[var(--ink-primary)]">
                  {srv.name}
                </span>
                <span
                  className={`font-mono-ui text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                    srv.healthy
                      ? 'bg-[var(--accent-mint)] text-[var(--ink-primary)]'
                      : 'bg-rose-600 text-white'
                  }`}
                >
                  <HeartPulse className="w-3 h-3" />
                  {srv.healthy ? 'UP' : 'DOWN'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-center font-mono-ui text-[11px]">
                <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-1.5">
                  <div className="text-[10px] text-[var(--ink-muted)]">Đang giữ</div>
                  <div className="text-sm font-bold text-[var(--ink-primary)]">{srv.activeConns}</div>
                </div>
                <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-1.5">
                  <div className="text-[10px] text-[var(--ink-muted)]">Đã xử lý</div>
                  <div className="text-sm font-bold text-[var(--ink-primary)]">{srv.handledTotal}</div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleHealth(srv.id)}
                  className={`flex-1 px-2 py-1 rounded-lg border font-mono-ui text-[11px] font-semibold cursor-pointer inline-flex items-center justify-center gap-1 ${
                    srv.healthy
                      ? 'bg-[var(--accent-rose-soft)] border-rose-500/50 text-[var(--text-danger)]'
                      : 'bg-[var(--accent-mint-soft)] border-emerald-600/50 text-[var(--text-success)]'
                  }`}
                >
                  <Power className="w-3 h-3" />
                  {srv.healthy ? 'Tắt máy' : 'Bật lại'}
                </button>
                {srv.healthy && srv.activeConns > 0 && (
                  <button
                    type="button"
                    onClick={() => finishActiveConn(srv.id)}
                    className="px-2 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono-ui text-[11px] text-[var(--ink-secondary)] cursor-pointer"
                    title="Giải phóng 1 kết nối xong việc"
                  >
                    -1 conn
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Live routing log */}
      <div className="rounded-xl p-3 bg-[var(--bg-code)] border border-[var(--border-subtle)] font-mono-ui text-[11px] space-y-1">
        <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
          Nhật ký điều phối Load Balancer
        </div>
        {logs.map((line, i) => (
          <div
            key={i}
            className={
              line.startsWith('✗') || line.startsWith('⚠')
                ? 'text-[var(--text-danger)]'
                : 'text-[var(--ink-primary)]'
            }
          >
            {line}
          </div>
        ))}
      </div>
    </div>
  );
}
