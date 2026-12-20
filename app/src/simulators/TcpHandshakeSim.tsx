import { useState } from 'react';
import { Activity, RotateCcw } from 'lucide-react';
import { IsometricNode } from '../diagram/IsometricNode';

export type TransportProto = 'TCP' | 'UDP';

export interface TransportEvent {
  step: number;
  direction: 'C→S' | 'S→C' | 'LOCAL';
  label: string;
  detail: string;
  dropped?: boolean;
}

export function simulateTransport(
  proto: TransportProto,
  dropDataPacket: boolean
): { events: TransportEvent[]; totalMs: number; delivered: boolean } {
  if (proto === 'UDP') {
    if (dropDataPacket) {
      return {
        events: [
          {
            step: 1,
            direction: 'C→S',
            label: 'UDP DATA (seq=1)',
            detail: 'Gửi thẳng không bắt tay — gói bị rớt giữa đường!',
            dropped: true,
          },
          {
            step: 2,
            direction: 'LOCAL',
            label: 'Không gửi lại',
            detail: 'UDP không có ACK nên Client không hề biết gói đã mất.',
          },
        ],
        totalMs: 18,
        delivered: false,
      };
    }
    return {
      events: [
        {
          step: 1,
          direction: 'C→S',
          label: 'UDP DATA',
          detail: 'Gửi thẳng không cần bắt tay — tới nơi siêu nhanh.',
        },
      ],
      totalMs: 18,
      delivered: true,
    };
  }

  const events: TransportEvent[] = [
    { step: 1, direction: 'C→S', label: 'SYN (seq=100)', detail: 'Client xin mở kết nối.' },
    {
      step: 2,
      direction: 'S→C',
      label: 'SYN-ACK (seq=300, ack=101)',
      detail: 'Server đồng ý và xác nhận seq=101.',
    },
    {
      step: 3,
      direction: 'C→S',
      label: 'ACK (ack=301)',
      detail: 'Hoàn tất bắt tay 3 bước — kênh tin cậy đã mở.',
    },
  ];

  if (dropDataPacket) {
    events.push(
      {
        step: 4,
        direction: 'C→S',
        label: 'DATA "Chuyển 500k" (seq=101)',
        detail: 'Gói dữ liệu bị mất trên đường truyền!',
        dropped: true,
      },
      {
        step: 5,
        direction: 'LOCAL',
        label: 'Timeout (200 ms)',
        detail: 'Client không thấy ACK → tự động gửi lại gói seq=101.',
      },
      {
        step: 6,
        direction: 'C→S',
        label: 'RETRANSMIT DATA (seq=101)',
        detail: 'Gửi lại lần 2 → tới nơi an toàn.',
      },
      {
        step: 7,
        direction: 'S→C',
        label: 'ACK (ack=116)',
        detail: 'Server xác nhận đã nhận đủ dữ liệu.',
      }
    );
    return { events, totalMs: 290, delivered: true };
  }

  events.push(
    {
      step: 4,
      direction: 'C→S',
      label: 'DATA "Chuyển 500k" (seq=101)',
      detail: 'Gửi dữ liệu qua kênh TCP đã thiết lập.',
    },
    {
      step: 5,
      direction: 'S→C',
      label: 'ACK (ack=116)',
      detail: 'Server xác nhận đã nhận đủ 100% dữ liệu.',
    }
  );
  return { events, totalMs: 72, delivered: true };
}

export function TcpHandshakeSim() {
  const [proto, setProto] = useState<TransportProto>('TCP');
  const [dropPacket, setDropPacket] = useState(true);
  const [visibleSteps, setVisibleSteps] = useState(0);

  const sim = simulateTransport(proto, dropPacket);
  const shown = sim.events.slice(0, visibleSteps);
  const isDone = visibleSteps >= sim.events.length;
  const latest = shown[shown.length - 1];

  const handleNext = () => {
    setVisibleSteps((v) => Math.min(sim.events.length, v + 1));
  };

  const handleReset = (nextProto = proto, nextDrop = dropPacket) => {
    setProto(nextProto);
    setDropPacket(nextDrop);
    setVisibleSteps(0);
  };

  const ladderHeight = Math.max(250, 120 + sim.events.length * 42);

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
          <Activity className="w-4 h-4 text-sky-500" />
          Mô phỏng trực quan: TCP 3-Way Handshake vs UDP
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleReset('TCP', dropPacket)}
            className={`btn-framed px-3 py-1 text-xs ${
              proto === 'TCP' ? 'bg-[var(--accent-blue)]' : 'bg-[var(--bg-surface)]'
            }`}
          >
            TCP (Tin cậy)
          </button>
          <button
            type="button"
            onClick={() => handleReset('UDP', dropPacket)}
            className={`btn-framed px-3 py-1 text-xs ${
              proto === 'UDP' ? 'bg-[var(--accent-peach)]' : 'bg-[var(--bg-surface)]'
            }`}
          >
            UDP (Siêu nhẹ)
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-xs font-mono-ui cursor-pointer">
          <input
            type="checkbox"
            checked={dropPacket}
            onChange={(e) => handleReset(proto, e.target.checked)}
          />
          Giả lập rớt gói DATA giữa đường
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleNext}
            disabled={isDone}
            className="btn-framed px-3.5 py-1.5 text-xs bg-[var(--accent-mint)]"
          >
            {visibleSteps === 0 ? 'Bắt đầu gửi →' : isDone ? 'Đã xong' : 'Bước tiếp theo →'}
          </button>
          <button
            type="button"
            onClick={() => setVisibleSteps(sim.events.length)}
            disabled={isDone}
            className="btn-framed px-3 py-1.5 text-xs bg-[var(--bg-surface)]"
          >
            Chạy hết
          </button>
          <button
            type="button"
            onClick={() => setVisibleSteps(0)}
            className="btn-framed p-1.5 text-xs bg-[var(--bg-surface)]"
            title="Chạy lại"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live Visual Isometric + Sequence Ladder SVG Stage */}
      <div className="overflow-hidden rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--stage-bg)]">
        <svg viewBox={`0 0 860 ${ladderHeight}`} className="w-full h-auto block select-none">
          <defs>
            <pattern id="tcp-sim-grid" width="56" height="32" patternUnits="userSpaceOnUse">
              <path d="M 0 16 L 28 0 L 56 16 L 28 32 Z" fill="none" stroke="var(--grid-line)" strokeWidth="1" />
            </pattern>
            <marker id="tcp-arr-right" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="currentColor" />
            </marker>
          </defs>
          <rect width="860" height={ladderHeight} fill="url(#tcp-sim-grid)" opacity="0.85" />

          {/* Lifelines */}
          <line x1="180" y1="138" x2="180" y2={ladderHeight - 14} stroke="var(--edge-line)" strokeWidth="2" strokeDasharray="6 5" />
          <line x1="680" y1="138" x2="680" y2={ladderHeight - 14} stroke="var(--edge-line)" strokeWidth="2" strokeDasharray="6 5" />

          {/* Top 3D Isometric Actors */}
          <g transform="scale(0.84) translate(34, 10)">
            <IsometricNode
              id="tcp-c"
              kind="browser"
              label="Client"
              sublabel="Cổng tạm :54321"
              x={180}
              y={58}
              visible
              highlighted={latest?.direction === 'C→S' || latest?.direction === 'LOCAL'}
            />
          </g>
          <g transform="scale(0.84) translate(130, 10)">
            <IsometricNode
              id="tcp-s"
              kind="server"
              label="Server"
              sublabel="Cổng :443"
              x={680}
              y={58}
              visible
              highlighted={latest?.direction === 'S→C'}
              isActivePacketTarget={isDone && sim.delivered}
            />
          </g>

          {/* Animated Ladder Arrows */}
          {shown.map((ev, idx) => {
            const y = 148 + idx * 38;
            const isLatest = idx === shown.length - 1;
            const color = ev.dropped
              ? '#ef4444'
              : ev.direction === 'LOCAL'
                ? '#f59e0b'
                : ev.direction === 'S→C'
                  ? '#22c55e'
                  : '#38bdf8';

            if (ev.direction === 'LOCAL') {
              return (
                <g key={ev.step}>
                  <rect
                    x="210"
                    y={y - 13}
                    width="440"
                    height="24"
                    rx="12"
                    fill="var(--pill-bg)"
                    stroke={color}
                    strokeWidth={isLatest ? '2' : '1.4'}
                  />
                  <text
                    x="430"
                    y={y + 3}
                    textAnchor="middle"
                    className="font-mono-ui"
                    fontSize="11"
                    fontWeight="700"
                    fill="var(--ink-primary)"
                  >
                    ⏱ {ev.label} — {ev.detail}
                  </text>
                </g>
              );
            }

            const fromX = ev.direction === 'C→S' ? 186 : 674;
            const toX = ev.dropped ? 445 : ev.direction === 'C→S' ? 674 : 186;
            const midX = (fromX + toX) / 2;

            return (
              <g key={ev.step} color={color}>
                <line
                  x1={fromX}
                  y1={y}
                  x2={toX}
                  y2={y}
                  stroke={color}
                  strokeWidth={isLatest ? '3' : '2'}
                  strokeDasharray={ev.dropped ? '6 4' : undefined}
                  markerEnd={ev.dropped ? undefined : 'url(#tcp-arr-right)'}
                />
                {ev.dropped && (
                  <g transform={`translate(${toX}, ${y})`}>
                    <circle r="10" fill="#ef4444" />
                    <text x="0" y="4" textAnchor="middle" fontSize="11" fontWeight="800" fill="#ffffff">
                      ✕
                    </text>
                  </g>
                )}
                <rect
                  x={midX - Math.min(ev.label.length * 3.8 + 14, 160)}
                  y={y - 22}
                  width={Math.min(ev.label.length * 7.6 + 28, 320)}
                  height="18"
                  rx="9"
                  fill="var(--pill-bg)"
                  stroke={color}
                  strokeWidth="1.3"
                />
                <text
                  x={midX}
                  y={y - 9.5}
                  textAnchor="middle"
                  className="font-mono-ui"
                  fontSize="10.5"
                  fontWeight="700"
                  fill="var(--ink-primary)"
                >
                  {ev.label}
                </text>
              </g>
            );
          })}

          {shown.length === 0 && (
            <text
              x="430"
              y="195"
              textAnchor="middle"
              className="font-mono-ui"
              fontSize="12"
              fill="var(--ink-muted)"
            >
              Bấm &quot;Bắt đầu gửi →&quot; để quan sát từng gói {proto} bay giữa Client và Server
            </text>
          )}
        </svg>
      </div>

      {/* Concise latest explanation + final result */}
      {latest && (
        <div className="rounded-lg px-3.5 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono-ui text-[var(--ink-secondary)]">
          <strong className="text-[var(--ink-primary)]">Bước {latest.step}: {latest.label}</strong> — {latest.detail}
        </div>
      )}

      {isDone && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-ui px-3.5 py-2.5 rounded-lg bg-[var(--accent-lavender-soft)] border border-[var(--accent-lavender)]">
          <span>
            Kết quả:{' '}
            <strong className={sim.delivered ? 'text-[var(--text-success)]' : 'text-[var(--text-danger)]'}>
              {sim.delivered ? '✓ Dữ liệu tới nơi đầy đủ 100%' : '✕ Dữ liệu bị mất vĩnh viễn'}
            </strong>
          </span>
          <span>
            Tổng thời gian: <strong>{sim.totalMs} ms</strong>
          </span>
        </div>
      )}
    </div>
  );
}
