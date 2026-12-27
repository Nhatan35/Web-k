import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { DiagramEdge, DiagramNode, Packet, PacketType } from '../types';
import { IsometricNode } from './IsometricNode';
import { NODE_STYLE } from './NodeIcon';

interface DiagramCanvasProps {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  visibleNodes: string[];
  highlight?: string[];
  packets: Packet[];
  isPaused: boolean;
  replayKey: number;
  speed?: number;
}

export const PACKET_COLORS: Record<PacketType, { dot: string; glow: string; label: string }> = {
  request: { dot: '#f59e0b', glow: 'rgba(245, 158, 11, 0.42)', label: 'Request' },
  response: { dot: '#22c55e', glow: 'rgba(34, 197, 94, 0.42)', label: 'Response' },
  dns: { dot: '#a855f7', glow: 'rgba(168, 85, 247, 0.42)', label: 'DNS' },
  syn: { dot: '#38bdf8', glow: 'rgba(56, 189, 248, 0.42)', label: 'Handshake' },
  event: { dot: '#06b6d4', glow: 'rgba(6, 182, 212, 0.42)', label: 'Event' },
  error: { dot: '#ef4444', glow: 'rgba(239, 68, 68, 0.45)', label: 'Lỗi' },
  lost: { dot: '#ef4444', glow: 'rgba(239, 68, 68, 0.45)', label: 'Mất gói' },
};

/**
 * Trim edge endpoints so lines and arrowheads connect cleanly to the outer rim
 * of each 3D isometric block rather than stabbing into its center.
 */
function getTrimmedSegment(a: DiagramNode, b: DiagramNode, trimStart = 58, trimEnd = 62) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  const safeStart = Math.min(trimStart, dist * 0.35);
  const safeEnd = Math.min(trimEnd, dist * 0.35);
  return {
    x1: a.x + ux * safeStart,
    y1: a.y + uy * safeStart,
    x2: b.x - ux * safeEnd,
    y2: b.y - uy * safeEnd,
  };
}

function getEdgeControlPoint(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  curveOffset = 0
) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  return { cx: mx + nx * curveOffset, cy: my + ny * curveOffset };
}

function pointOnQuad(
  ax: number,
  ay: number,
  cx: number,
  cy: number,
  bx: number,
  by: number,
  t: number
) {
  const u = 1 - t;
  return {
    x: u * u * ax + 2 * u * t * cx + t * t * bx,
    y: u * u * ay + 2 * u * t * cy + t * t * by,
  };
}

export function DiagramCanvas({
  nodes,
  edges,
  visibleNodes,
  highlight = [],
  packets,
  isPaused,
  replayKey,
  speed = 1,
}: DiagramCanvasProps) {
  const visibleSet = useMemo(() => new Set(visibleNodes), [visibleNodes]);
  const highlightSet = useMemo(() => new Set(highlight), [highlight]);
  const nodeMap = useMemo(() => {
    const m = new Map<string, DiagramNode>();
    for (const n of nodes) m.set(n.id, n);
    return m;
  }, [nodes]);

  const [elapsedMs, setElapsedMs] = useState(0);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  useEffect(() => {
    setElapsedMs(0);
    lastFrameRef.current = null;
  }, [replayKey, packets]);

  useEffect(() => {
    setSelectedNodeId(null);
  }, [nodes]);

  useEffect(() => {
    if (isPaused || packets.length === 0) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastFrameRef.current !== null) {
        const dt = Math.min(now - lastFrameRef.current, 60) * speed;
        setElapsedMs((prev) => prev + dt);
      }
      lastFrameRef.current = now;
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPaused, packets, speed]);

  const perPacketMs = 1900;
  const cycleMs = Math.max(1, packets.length * perPacketMs + 650);
  const cyclePos = elapsedMs % cycleMs;

  const activeIdx =
    packets.length > 0
      ? Math.min(packets.length - 1, Math.floor(cyclePos / perPacketMs))
      : -1;
  const activePacket = activeIdx >= 0 ? packets[activeIdx] : null;
  const activeLocal = activeIdx >= 0 ? cyclePos - activeIdx * perPacketMs : 0;
  const isPacketInFlight = activePacket !== null && activeLocal >= 0 && activeLocal <= perPacketMs;

  const activeLegendTypes = useMemo(() => {
    const s = new Set<PacketType>();
    for (const p of packets) s.add(p.type);
    return Array.from(s);
  }, [packets]);

  const selectedNode = selectedNodeId ? nodeMap.get(selectedNodeId) : undefined;
  const selectedConnectedPackets = useMemo(() => {
    if (!selectedNodeId) return [];
    return packets.filter((p) => p.from === selectedNodeId || p.to === selectedNodeId);
  }, [packets, selectedNodeId]);

  return (
    <div className="w-full overflow-hidden rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--stage-bg)] shadow-sm flex flex-col">
      {/* Top docked Live Sequence Trace Strip — single compact horizontal row so 3D stage stays above the fold! */}
      {packets.length > 0 && (
        <div className="px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--hud-bg)] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="text-[10px] font-mono-ui uppercase tracking-wider text-[var(--ink-muted)] mr-0.5 shrink-0">
            Luồng ({speed}×):
          </span>
          {packets.map((p, i) => {
            const isCurrent = i === activeIdx && isPacketInFlight;
            const isPast = i < activeIdx;
            const pColor = PACKET_COLORS[p.type].dot;
            const fromName = nodeMap.get(p.from)?.label ?? p.from;
            const toName = nodeMap.get(p.to)?.label ?? p.to;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setElapsedMs(i * perPacketMs + 40)}
                title={`Bấm để phát ngay gói: ${p.label ?? PACKET_COLORS[p.type].label} (${fromName} → ${toName})`}
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono-ui transition border cursor-pointer shrink-0 whitespace-nowrap hover:border-[var(--border-strong)] ${
                  isCurrent
                    ? 'bg-[var(--bg-card)] border-[var(--border-strong)] text-[var(--ink-primary)] font-semibold shadow-sm'
                    : isPast
                      ? 'bg-[var(--bg-surface)]/70 border-[var(--border-subtle)] text-[var(--ink-primary)] opacity-90'
                      : 'bg-transparent border-[var(--border-subtle)]/60 text-[var(--ink-secondary)] opacity-85'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: pColor,
                    boxShadow: isCurrent ? `0 0 8px ${pColor}` : undefined,
                  }}
                />
                <span>{p.label ?? PACKET_COLORS[p.type].label}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="relative">
      <svg
        viewBox="0 25 1000 445"
        className="w-full h-auto block select-none min-h-[290px] sm:min-h-[360px] max-h-[430px]"
        role="img"
        aria-label="Sơ đồ 3D isometric minh họa giao tiếp mạng"
      >
        <defs>
          {/* True isometric diamond grid */}
          <pattern id="iso-grid" width="64" height="37" patternUnits="userSpaceOnUse">
            <path
              d="M 0 18.5 L 32 0 L 64 18.5 L 32 37 Z"
              fill="none"
              stroke="var(--grid-line)"
              strokeWidth="1"
            />
          </pattern>

          {/* Soft vignette mask */}
          <radialGradient id="iso-fade-grad" cx="46%" cy="52%" r="52%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="65%" stopColor="#ffffff" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          <mask id="iso-fade-mask">
            <rect width="1000" height="540" fill="url(#iso-fade-grad)" />
          </mask>

          {/* Crisp arrowheads */}
          <marker
            id="edge-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="var(--edge-line)" />
          </marker>
          <marker
            id="edge-arrow-active"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#f59e0b" />
          </marker>
        </defs>

        {/* Fading Isometric Grid Background */}
        <rect width="1000" height="540" fill="url(#iso-grid)" mask="url(#iso-fade-mask)" />

        {/* Connection Rails */}
        {edges.map((edge, i) => {
          const a = nodeMap.get(edge.from);
          const b = nodeMap.get(edge.to);
          if (!a || !b) return null;
          const visible = visibleSet.has(edge.from) && visibleSet.has(edge.to);
          const isEdgeActive =
            isPacketInFlight &&
            activePacket &&
            ((activePacket.from === edge.from && activePacket.to === edge.to) ||
              (activePacket.from === edge.to && activePacket.to === edge.from));

          const activeColor = isEdgeActive && activePacket ? PACKET_COLORS[activePacket.type].dot : undefined;
          const seg = getTrimmedSegment(a, b, 58, 60);
          const { cx, cy } = getEdgeControlPoint(seg.x1, seg.y1, seg.x2, seg.y2, 0);

          return (
            <g
              key={`${edge.from}-${edge.to}-${i}`}
              style={{
                opacity: visible ? 1 : 0.06,
                transition: 'opacity 360ms ease',
              }}
            >
              {/* Soft glow rail when active */}
              {isEdgeActive && activeColor && (
                <path
                  d={`M ${seg.x1} ${seg.y1} Q ${cx} ${cy} ${seg.x2} ${seg.y2}`}
                  fill="none"
                  stroke={activeColor}
                  strokeWidth="7"
                  strokeLinecap="round"
                  opacity="0.24"
                />
              )}
              {/* Crisp rail line */}
              <path
                d={`M ${seg.x1} ${seg.y1} Q ${cx} ${cy} ${seg.x2} ${seg.y2}`}
                fill="none"
                stroke={activeColor ?? 'var(--edge-line)'}
                strokeWidth={isEdgeActive ? '2.6' : '1.9'}
                strokeDasharray={edge.dashed ? '6 5' : undefined}
                strokeLinecap="round"
                markerEnd={isEdgeActive ? undefined : 'url(#edge-arrow)'}
              />
              {/* Clean auto-fitted edge label — never collides with adjacent 3D cubes */}
              {edge.label && visible && (() => {
                const dist = Math.hypot(b.x - a.x, b.y - a.y);
                const availW = Math.max(52, dist - 118);
                const charW = 5.7;
                const maxChars = Math.max(8, Math.floor((availW - 14) / charW));
                const displayLabel =
                  edge.label.length > maxChars
                    ? `${edge.label.slice(0, maxChars - 1).trimEnd()}…`
                    : edge.label;
                const pillW = Math.min(availW, displayLabel.length * charW + 14);
                return (
                  <g transform={`translate(${cx}, ${cy - 13})`}>
                    <title>{edge.label}</title>
                    <rect
                      x={-pillW / 2}
                      y="-9"
                      width={pillW}
                      height="16.5"
                      rx="6"
                      fill="var(--stage-bg)"
                      stroke="var(--border-subtle)"
                      strokeWidth="0.8"
                      opacity="0.94"
                    />
                    <text
                      x="0"
                      y="2.5"
                      textAnchor="middle"
                      className="font-mono-ui"
                      fontSize="9.5"
                      fontWeight={isEdgeActive ? '700' : '500'}
                      fill={activeColor ?? 'var(--ink-secondary)'}
                    >
                      {displayLabel}
                    </text>
                  </g>
                );
              })()}
            </g>
          );
        })}

        {/* 3D Isometric Nodes */}
        {nodes.map((node) => {
          const isTarget =
            isPacketInFlight && activePacket !== null && activePacket.to === node.id;
          const isSource =
            isPacketInFlight && activePacket !== null && activePacket.from === node.id;

          return (
            <IsometricNode
              key={node.id}
              id={node.id}
              kind={node.kind}
              label={node.label}
              sublabel={node.sublabel}
              x={node.x}
              y={node.y}
              visible={visibleSet.has(node.id)}
              highlighted={highlightSet.has(node.id) || isSource}
              isActivePacketTarget={isTarget}
              selected={selectedNodeId === node.id}
              onSelect={(clickedId) =>
                setSelectedNodeId((prev) => (prev === clickedId ? null : clickedId))
              }
            />
          );
        })}

        {/* Animated Comet-Trail Packets (clean glowing beads — zero text collision!) */}
        {packets.map((pkt, idx) => {
          const a = nodeMap.get(pkt.from);
          const b = nodeMap.get(pkt.to);
          if (!a || !b) return null;
          const start = idx * perPacketMs;
          const local = cyclePos - start;
          if (local < 0 || local > perPacketMs) return null;

          const rawT = Math.min(1, local / (perPacketMs - 220));
          const easedT = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
          const seg = getTrimmedSegment(a, b, 52, 54);
          const curve = idx % 2 === 0 ? -10 : 10;
          const { cx, cy } = getEdgeControlPoint(seg.x1, seg.y1, seg.x2, seg.y2, curve);

          const isLost = pkt.type === 'lost';
          const effectiveT = isLost ? Math.min(easedT, 0.55) : easedT;
          const pos = pointOnQuad(seg.x1, seg.y1, cx, cy, seg.x2, seg.y2, effectiveT);
          const trail1 = pointOnQuad(seg.x1, seg.y1, cx, cy, seg.x2, seg.y2, Math.max(0, effectiveT - 0.06));
          const trail2 = pointOnQuad(seg.x1, seg.y1, cx, cy, seg.x2, seg.y2, Math.max(0, effectiveT - 0.12));
          const dropY = isLost && rawT > 0.55 ? (rawT - 0.55) * 85 : 0;
          const opacity = isLost && rawT > 0.72 ? Math.max(0, 1 - (rawT - 0.72) / 0.28) : 1;
          const pStyle = PACKET_COLORS[pkt.type];

          return (
            <g key={`pkt-${idx}`} opacity={opacity}>
              {!isLost && effectiveT > 0.12 && (
                <circle cx={trail2.x} cy={trail2.y} r="3.2" fill={pStyle.dot} opacity="0.28" />
              )}
              {!isLost && effectiveT > 0.06 && (
                <circle cx={trail1.x} cy={trail1.y} r="4.8" fill={pStyle.dot} opacity="0.52" />
              )}
              <g transform={`translate(${pos.x}, ${pos.y + dropY})`}>
                <circle r="16" fill={pStyle.glow} />
                <circle r="7" fill={pStyle.dot} stroke="#ffffff" strokeWidth="2.2" />
                {isLost && rawT > 0.5 && (
                  <g transform="translate(0, -18)">
                    <circle r="10" fill="#ef4444" />
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="800"
                      fill="#ffffff"
                    >
                      ✕
                    </text>
                  </g>
                )}
              </g>
            </g>
          );
        })}
      </svg>
      </div>

      {/* Bottom docked Legend + Selected Node Inspector Strip (zero SVG overlap!) */}
      <div className="px-3.5 py-2 border-t border-[var(--border-subtle)] bg-[var(--hud-bg)] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-ui text-[var(--ink-secondary)]">
        <div className="flex flex-wrap items-center gap-3">
          {activeLegendTypes.map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{
                  backgroundColor: PACKET_COLORS[t].dot,
                  boxShadow: `0 0 6px ${PACKET_COLORS[t].dot}`,
                }}
              />
              {PACKET_COLORS[t].label}
            </span>
          ))}
          {!selectedNode && (
            <span className="hidden sm:inline text-[var(--ink-muted)] border-l border-[var(--border-subtle)] pl-2.5">
              Bấm vào khối 3D bất kỳ để xem chi tiết
            </span>
          )}
        </div>

        {selectedNode && (
          <div className="flex flex-wrap items-center gap-2 px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-strong)] text-[var(--ink-primary)]">
            <span className="text-[10px] uppercase text-[var(--ink-muted)]">
              {NODE_STYLE[selectedNode.kind].tag}:
            </span>
            <strong>{selectedNode.label}</strong>
            {selectedNode.sublabel && (
              <span className="text-[var(--ink-secondary)]">({selectedNode.sublabel})</span>
            )}
            {selectedConnectedPackets.length > 0 && (
              <span className="text-[var(--ink-secondary)] border-l border-[var(--border-subtle)] pl-2">
                {selectedConnectedPackets
                  .map((p) => `${p.from === selectedNode.id ? '↗' : '↙'} ${p.label ?? PACKET_COLORS[p.type].label}`)
                  .join(' · ')}
              </span>
            )}
            <button
              type="button"
              onClick={() => setSelectedNodeId(null)}
              className="p-0.5 rounded hover:bg-[var(--bg-surface)] cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
