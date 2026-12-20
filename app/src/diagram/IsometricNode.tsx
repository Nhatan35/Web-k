import type { NodeKind } from '../types';
import { NODE_STYLE, NodeGlyph } from './NodeIcon';

interface Palette3D {
  top: string;
  topHighlight: string;
  left: string;
  right: string;
  stroke: string;
  glow: string;
  badgeBg: string;
}

export const ISO_PALETTE: Record<NodeKind, Palette3D> = {
  browser: {
    top: '#c2dbf8',
    topHighlight: '#e2effd',
    left: '#8eb6e8',
    right: '#6997d2',
    stroke: '#1c1d22',
    glow: '#60a5fa',
    badgeBg: '#3b82f6',
  },
  phone: {
    top: '#c2dbf8',
    topHighlight: '#e2effd',
    left: '#8eb6e8',
    right: '#6997d2',
    stroke: '#1c1d22',
    glow: '#60a5fa',
    badgeBg: '#3b82f6',
  },
  terminal: {
    top: '#c9ecc9',
    topHighlight: '#e5f7e5',
    left: '#93d19a',
    right: '#6eb477',
    stroke: '#1c1d22',
    glow: '#4ade80',
    badgeBg: '#16a34a',
  },
  server: {
    top: '#bdd8f6',
    topHighlight: '#dfeefc',
    left: '#8ab1e3',
    right: '#6692cc',
    stroke: '#1c1d22',
    glow: '#60a5fa',
    badgeBg: '#2563eb',
  },
  router: {
    top: '#fee4c4',
    topHighlight: '#fff3e2',
    left: '#f5be82',
    right: '#df9d58',
    stroke: '#1c1d22',
    glow: '#fb923c',
    badgeBg: '#ea580c',
  },
  isp: {
    top: '#fee4c4',
    topHighlight: '#fff3e2',
    left: '#f5be82',
    right: '#df9d58',
    stroke: '#1c1d22',
    glow: '#fb923c',
    badgeBg: '#ea580c',
  },
  dns: {
    top: '#dfd4f7',
    topHighlight: '#f1ecfc',
    left: '#b7a1e6',
    right: '#947bcf',
    stroke: '#1c1d22',
    glow: '#a78bfa',
    badgeBg: '#7c3aed',
  },
  db: {
    top: '#dfd4f7',
    topHighlight: '#f1ecfc',
    left: '#b7a1e6',
    right: '#947bcf',
    stroke: '#1c1d22',
    glow: '#a78bfa',
    badgeBg: '#7c3aed',
  },
  cdn: {
    top: '#fee4c4',
    topHighlight: '#fff3e2',
    left: '#f5be82',
    right: '#df9d58',
    stroke: '#1c1d22',
    glow: '#fb923c',
    badgeBg: '#ea580c',
  },
  lb: {
    top: '#fee4c4',
    topHighlight: '#fff3e2',
    left: '#f5be82',
    right: '#df9d58',
    stroke: '#1c1d22',
    glow: '#fb923c',
    badgeBg: '#ea580c',
  },
  queue: {
    top: '#dfd4f7',
    topHighlight: '#f1ecfc',
    left: '#b7a1e6',
    right: '#947bcf',
    stroke: '#1c1d22',
    glow: '#a78bfa',
    badgeBg: '#7c3aed',
  },
  cache: {
    top: '#d2edc5',
    topHighlight: '#eaf8e3',
    left: '#9ed38a',
    right: '#79b564',
    stroke: '#1c1d22',
    glow: '#4ade80',
    badgeBg: '#16a34a',
  },
  docker: {
    top: '#bae3f9',
    topHighlight: '#e0f4fd',
    left: '#7cc4ee',
    right: '#52a3d6',
    stroke: '#1c1d22',
    glow: '#38bdf8',
    badgeBg: '#0284c7',
  },
  attacker: {
    top: '#f9c7c7',
    topHighlight: '#fde5e5',
    left: '#eb9494',
    right: '#d66e6e',
    stroke: '#1c1d22',
    glow: '#f87171',
    badgeBg: '#dc2626',
  },
};

interface IsometricNodeProps {
  id: string;
  kind: NodeKind;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  visible: boolean;
  highlighted: boolean;
  isActivePacketTarget?: boolean;
  selected?: boolean;
  statusPill?: string;
  onSelect?: (id: string) => void;
}

/**
 * Chunky, beveled 3D isometric node inspired by Designed to Scale:
 * - Soft ambient floor shadow
 * - Smooth beveled top/left/right 3D faces with top rim specular highlight
 * - Distinct silhouette for Clients (platform + people/screen), Servers (tower + rack slots),
 *   Databases (cylinder stack), and Routers/DNS (beveled prism)
 * - Clean floating pill badge underneath (never clips) + optional floating top status pill
 */
export function IsometricNode({
  id,
  kind,
  label,
  sublabel,
  x,
  y,
  visible,
  highlighted,
  isActivePacketTarget = false,
  selected = false,
  statusPill,
  onSelect,
}: IsometricNodeProps) {
  const pal = ISO_PALETTE[kind];
  const meta = NODE_STYLE[kind];
  const isCylinder = kind === 'db' || kind === 'cache';
  const isClient = kind === 'browser' || kind === 'phone' || kind === 'terminal';
  const isServer = kind === 'server' || kind === 'lb' || kind === 'cdn';

  const pillWidth = Math.max(
    label.length * 7.6 + 28,
    sublabel ? sublabel.length * 6.4 + 24 : 0,
    118
  );

  const glowActive = (highlighted || isActivePacketTarget || selected) && visible;

  return (
    <g
      transform={`translate(${x}, ${y})`}
      role={onSelect ? 'button' : undefined}
      tabIndex={visible && onSelect ? 0 : -1}
      aria-label={`${label}${sublabel ? ` (${sublabel})` : ''} — bấm để xem chi tiết`}
      aria-pressed={selected}
      onClick={() => onSelect?.(id)}
      onKeyDown={(e) => {
        if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onSelect(id);
        }
      }}
      style={{
        opacity: visible ? 1 : 0.22,
        transition: 'opacity 360ms ease',
        cursor: onSelect ? 'pointer' : 'default',
        outline: 'none',
      }}
    >
      {/* Grounded elliptical shadow */}
      <ellipse
        cx="0"
        cy="36"
        rx="62"
        ry="25"
        fill="#000000"
        opacity={visible ? 0.24 : 0}
      />

      {/* Active / highlighted glowing halo ring on floor */}
      {glowActive && (
        <g>
          <ellipse
            cx="0"
            cy="24"
            rx="70"
            ry="32"
            fill={pal.glow}
            opacity="0.16"
          />
          <ellipse
            cx="0"
            cy="24"
            rx="66"
            ry="29"
            fill="none"
            stroke={pal.glow}
            strokeWidth="2.2"
            strokeDasharray={selected ? undefined : '6 4'}
            opacity="0.95"
          />
        </g>
      )}

      {/* 3D Isometric Body */}
      {isCylinder ? (
        <g>
          {/* Cylinder stack */}
          <path
            d="M -46,-10 L -46,20 A 46,21 0 0,0 46,20 L 46,-10 Z"
            fill={pal.left}
            stroke={pal.stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Right shading half */}
          <path
            d="M 0,-10 L 0,41 A 46,21 0 0,0 46,20 L 46,-10 Z"
            fill={pal.right}
            opacity="0.6"
          />
          {/* Disk rings */}
          <path
            d="M -46,5 A 46,21 0 0,0 46,5"
            fill="none"
            stroke={pal.stroke}
            strokeWidth="1.4"
            opacity="0.45"
          />
          {/* Top face */}
          <ellipse
            cx="0"
            cy="-10"
            rx="46"
            ry="21"
            fill={pal.top}
            stroke={pal.stroke}
            strokeWidth="2"
          />
          <ellipse
            cx="0"
            cy="-12"
            rx="34"
            ry="14"
            fill={pal.topHighlight}
            opacity="0.55"
          />
        </g>
      ) : isClient ? (
        <g>
          {/* Sleek Designed-to-Scale isometric platform base */}
          <path
            d="M -4,-34 Q 0,-36 4,-34 L 60,-7 Q 64,-5 60,-3 L 4,24 Q 0,26 -4,24 L -60,-3 Q -64,-5 -60,-7 Z"
            fill={pal.top}
            stroke={pal.stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Left extruded rim */}
          <path
            d="M -62,-4 L -4,24 L 0,25 L 0,36 L -4,35 L -62,7 Z"
            fill={pal.left}
            stroke={pal.stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Right extruded rim */}
          <path
            d="M 62,-4 L 4,24 L 0,25 L 0,36 L 4,35 L 62,7 Z"
            fill={pal.right}
            stroke={pal.stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Inner screen glass highlight */}
          <polygon
            points="0,-24 44,-4 0,16 -44,-4"
            fill={pal.topHighlight}
            opacity="0.55"
          />
        </g>
      ) : isServer ? (
        <g>
          {/* Chunky tall 3D server block */}
          {/* Top beveled diamond */}
          <path
            d="M -4,-40 Q 0,-42 4,-40 L 54,-16 Q 58,-14 54,-12 L 4,12 Q 0,14 -4,12 L -54,-12 Q -58,-14 -54,-16 Z"
            fill={pal.top}
            stroke={pal.stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon
            points="0,-33 40,-14 0,5 -40,-14"
            fill={pal.topHighlight}
            opacity="0.45"
          />
          {/* Left face */}
          <path
            d="M -56,-13 L 0,13 L 0,39 L -56,13 Z"
            fill={pal.left}
            stroke={pal.stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Right face */}
          <path
            d="M 56,-13 L 0,13 L 0,39 L 56,13 Z"
            fill={pal.right}
            stroke={pal.stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Server rack vents & LED indicators on left face */}
          <line x1="-46" y1="2" x2="-12" y2="18" stroke={pal.stroke} strokeWidth="1.5" opacity="0.4" />
          <line x1="-46" y1="10" x2="-12" y2="26" stroke={pal.stroke} strokeWidth="1.5" opacity="0.4" />
          <circle cx="-46" cy="-4" r="2.6" fill={isActivePacketTarget ? '#22c55e' : '#1c1d22'} />
          <circle cx="-37" cy="0" r="2.2" fill="#1c1d22" opacity="0.45" />
        </g>
      ) : (
        <g>
          {/* Beveled Isometric Prism (Router / ISP / DNS / Docker / Queue) */}
          <path
            d="M -4,-37 Q 0,-39 4,-37 L 54,-13 Q 58,-11 54,-9 L 4,15 Q 0,17 -4,15 L -54,-9 Q -58,-11 -54,-13 Z"
            fill={pal.top}
            stroke={pal.stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon
            points="0,-30 39,-11 0,8 -39,-11"
            fill={pal.topHighlight}
            opacity="0.45"
          />
          <path
            d="M -56,-10 L 0,16 L 0,38 L -56,12 Z"
            fill={pal.left}
            stroke={pal.stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M 56,-10 L 0,16 L 0,38 L 56,12 Z"
            fill={pal.right}
            stroke={pal.stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Subtle hardware lights */}
          <circle cx="-42" cy="8" r="2.5" fill={isActivePacketTarget ? '#22c55e' : '#1c1d22'} opacity="0.75" />
          <circle cx="-32" cy="12.5" r="2.2" fill="#1c1d22" opacity="0.45" />
        </g>
      )}

      {/* Center crisp icon sitting cleanly on the top face */}
      <g transform={`translate(0, ${isClient ? -5 : -13}) scale(0.95)`} color="#1c1d22">
        <NodeGlyph kind={kind} />
      </g>

      {/* Optional Floating Top Status Pill (like "enough?" in Designed to Scale) */}
      {statusPill && visible && (
        <g transform="translate(0, -56)">
          <rect
            x={-(Math.min(statusPill.length, 26) * 3.6 + 14)}
            y="-12"
            width={Math.min(statusPill.length, 26) * 7.2 + 28}
            height="22"
            rx="11"
            fill="var(--pill-bg)"
            stroke={pal.glow}
            strokeWidth="1.6"
          />
          <text
            x="0"
            y="2.5"
            textAnchor="middle"
            className="font-mono-ui"
            fontSize="10.5"
            fontWeight="700"
            fill="var(--ink-primary)"
          >
            {statusPill.length > 26 ? `${statusPill.slice(0, 25)}…` : statusPill}
          </text>
        </g>
      )}

      {/* Floating Rounded Pill Label Underneath — crisp & never clips */}
      <g transform="translate(0, 62)">
        <rect
          x={-pillWidth / 2}
          y={sublabel ? -17 : -13}
          width={pillWidth}
          height={sublabel ? 38 : 26}
          rx="11"
          fill="var(--pill-bg)"
          stroke={selected ? pal.glow : 'var(--pill-border)'}
          strokeWidth={selected ? '2' : '1.4'}
        />
        <text
          x="0"
          y={sublabel ? -1 : 4}
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill="var(--ink-primary)"
        >
          {label}
        </text>
        {sublabel && (
          <text
            x="0"
            y="14"
            textAnchor="middle"
            className="font-mono-ui"
            fontSize="10"
            fill="var(--ink-secondary)"
          >
            {sublabel}
          </text>
        )}
      </g>

      {/* Tiny subtle role tag when selected */}
      {selected && visible && (
        <g transform={`translate(${pillWidth / 2 - 4}, 45)`}>
          <rect
            x="-22"
            y="-8"
            width="44"
            height="15"
            rx="7"
            fill={pal.badgeBg}
          />
          <text
            x="0"
            y="2.5"
            textAnchor="middle"
            className="font-mono-ui"
            fontSize="8.5"
            fontWeight="700"
            fill="#ffffff"
          >
            {meta.badge}
          </text>
        </g>
      )}
    </g>
  );
}
