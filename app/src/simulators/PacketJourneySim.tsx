import { useEffect, useState } from 'react';
import { Play, RotateCcw, Wifi } from 'lucide-react';
import { IsometricNode } from '../diagram/IsometricNode';
import type { NodeKind } from '../types';

interface HopLog {
  packetId: number;
  status: 'delivered' | 'lost-retried';
  totalMs: number;
}

const HOPS: { id: string; kind: NodeKind; label: string; sub: string; x: number }[] = [
  { id: 'c', kind: 'browser', label: 'Máy bạn', sub: 'LAN', x: 95 },
  { id: 'r', kind: 'router', label: 'Router nhà', sub: 'NAT', x: 270 },
  { id: 'i', kind: 'isp', label: 'ISP VN', sub: 'Viettel/FPT', x: 450 },
  { id: 'g', kind: 'router', label: 'Cáp biển', sub: 'APG / AAG', x: 630 },
  { id: 's', kind: 'server', label: 'Server', sub: 'Singapore', x: 810 },
];

export function PacketJourneySim() {
  const [message, setMessage] = useState('Xin chào Shopee!');
  const [lossRate, setLossRate] = useState(30);
  const [slowMode, setSlowMode] = useState(false);
  const [logs, setLogs] = useState<HopLog[]>([]);
  const [progress, setProgress] = useState<number>(0);

  useEffect(() => {
    if (logs.length === 0) return;
    setProgress(0);
    let raf = 0;
    const start = performance.now();
    const duration = slowMode ? 2400 : 1400;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setProgress(t);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [logs, slowMode]);

  const handleSend = () => {
    const baseHop = slowMode ? 45 : 12;
    const results: HopLog[] = [];
    for (let i = 1; i <= 4; i++) {
      const dropped = Math.random() * 100 < lossRate;
      const baseTotal = Math.round(baseHop * 3.5);
      results.push({
        packetId: i,
        status: dropped ? 'lost-retried' : 'delivered',
        totalMs: dropped ? baseTotal * 2 + 80 : baseTotal,
      });
    }
    setLogs(results);
  };

  const chunkSize = Math.max(1, Math.ceil(message.length / 4));
  const slices = [0, 1, 2, 3].map((i) => message.slice(i * chunkSize, (i + 1) * chunkSize) || '·');

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
          <Wifi className="w-4 h-4 text-amber-500" />
          Mô phỏng trực quan: Chia nhỏ gói tin (Packet Switching) qua 5 chặng
        </div>
        <span className="font-mono-ui text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--accent-blue-soft)] border border-[var(--accent-blue)]">
          Tương tác trực tiếp
        </span>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <div>
          <label className="block font-mono-ui text-[11px] text-[var(--ink-muted)] mb-1">
            Nội dung gửi đi
          </label>
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full px-3 py-1.5 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] text-xs font-mono-ui text-[var(--ink-primary)]"
          />
        </div>
        <div>
          <label className="block font-mono-ui text-[11px] text-[var(--ink-muted)] mb-1">
            Tỉ lệ mất gói ở cáp biển: <strong>{lossRate}%</strong>
          </label>
          <input
            type="range"
            min={0}
            max={80}
            step={10}
            value={lossRate}
            onChange={(e) => setLossRate(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
        </div>
        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => setSlowMode((v) => !v)}
            className={`btn-framed px-3 py-1.5 text-xs ${
              slowMode ? 'bg-[var(--accent-peach)]' : 'bg-[var(--bg-surface)]'
            }`}
          >
            {slowMode ? '4G yếu' : 'Cáp quang'}
          </button>
          <button
            type="button"
            onClick={handleSend}
            className="btn-framed px-3 py-1.5 text-xs bg-[var(--accent-mint)] inline-flex items-center gap-1"
          >
            <Play className="w-3.5 h-3.5" />
            Gửi 4 gói
          </button>
          {logs.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setLogs([]);
                setProgress(0);
              }}
              className="btn-framed p-1.5 text-xs bg-[var(--bg-surface)]"
              title="Xóa kết quả"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Live 3D Isometric 5-Hop Animated Stage */}
      <div className="overflow-hidden rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--stage-bg)]">
        <svg viewBox="0 0 905 245" className="w-full h-auto block select-none">
          <defs>
            <pattern id="pkt-sim-grid" width="56" height="32" patternUnits="userSpaceOnUse">
              <path d="M 0 16 L 28 0 L 56 16 L 28 32 Z" fill="none" stroke="var(--grid-line)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="905" height="245" fill="url(#pkt-sim-grid)" opacity="0.85" />

          {/* Connecting rail */}
          <line
            x1="95"
            y1="112"
            x2="810"
            y2="112"
            stroke="var(--edge-line)"
            strokeWidth="2.5"
            strokeDasharray="6 4"
          />

          {/* 5 Isometric Hops */}
          {HOPS.map((h) => (
            <g key={h.id} transform={`translate(${h.x}, 110) scale(0.76) translate(${-h.x}, -110)`}>
              <IsometricNode
                id={`hop-${h.id}`}
                kind={h.kind}
                label={h.label}
                sublabel={h.sub}
                x={h.x}
                y={110}
                visible
                highlighted={logs.length > 0 && progress >= 0.98 && h.id === 's'}
                isActivePacketTarget={logs.length > 0 && progress >= 0.98 && h.id === 's'}
              />
            </g>
          ))}

          {/* 4 Flying Packets */}
          {logs.map((log, idx) => {
            const stagger = idx * 0.14;
            const localT = Math.max(0, Math.min(1, (progress - stagger) / (1 - stagger)));
            const isLost = log.status === 'lost-retried';
            const laneY = 48 + idx * 14;
            const x = 95 + (810 - 95) * localT;
            const color = isLost && localT > 0.6 && localT < 0.85 ? '#ef4444' : '#22c55e';

            return (
              <g key={log.packetId} transform={`translate(${x}, ${laneY})`}>
                <circle r="11" fill={color} opacity="0.22" />
                <circle r="6" fill={color} stroke="#ffffff" strokeWidth="1.8" />
                <text
                  x="0"
                  y="-10"
                  textAnchor="middle"
                  className="font-mono-ui"
                  fontSize="9.5"
                  fontWeight="700"
                  fill="var(--ink-primary)"
                >
                  #{log.packetId}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Detailed packet breakdown */}
      {logs.length > 0 && (
        <div className="space-y-1.5">
          {logs.map((log, idx) => (
            <div
              key={log.packetId}
              className={`rounded-lg px-3 py-2 border text-xs font-mono-ui flex flex-wrap items-center justify-between gap-2 ${
                log.status === 'lost-retried'
                  ? 'bg-[var(--accent-rose-soft)] border-[var(--accent-rose)]'
                  : 'bg-[var(--accent-mint-soft)] border-[var(--accent-mint)]'
              }`}
            >
              <span>
                <strong>Gói #{log.packetId}</strong> &quot;{slices[idx]}&quot;
              </span>
              <span>
                {log.status === 'lost-retried'
                  ? '✕ Rớt ở chặng cáp biển → tự gửi lại → ✓ Đã tới'
                  : '✓ Tới đích nguyên vẹn'}
              </span>
              <span className="font-bold">{log.totalMs} ms</span>
            </div>
          ))}
          <div className="text-xs text-[var(--ink-secondary)]">
            Tổng thời gian chờ gói cuối cùng:{' '}
            <strong className="font-mono-ui">
              {Math.max(...logs.map((l) => l.totalMs))} ms
            </strong>{' '}
            — Server chỉ ráp lại đủ thông điệp &quot;{message}&quot; khi cả 4 gói đã tới.
          </div>
        </div>
      )}
    </div>
  );
}
