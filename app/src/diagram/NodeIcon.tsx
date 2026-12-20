import type { NodeKind } from '../types';

export const NODE_STYLE: Record<
  NodeKind,
  { fill: string; badge: string; tag: string }
> = {
  browser: { fill: 'var(--accent-blue)', badge: 'CLIENT', tag: 'Trình duyệt' },
  phone: { fill: 'var(--accent-blue)', badge: 'MOBILE', tag: 'Điện thoại' },
  terminal: { fill: 'var(--accent-mint)', badge: 'CLI', tag: 'Terminal' },
  server: { fill: 'var(--accent-mint)', badge: 'SERVER', tag: 'Máy chủ' },
  router: { fill: 'var(--accent-peach)', badge: 'ROUTER', tag: 'Router' },
  isp: { fill: 'var(--accent-peach)', badge: 'ISP', tag: 'Nhà mạng' },
  dns: { fill: 'var(--accent-lavender)', badge: 'DNS', tag: 'DNS' },
  db: { fill: 'var(--accent-lavender)', badge: 'DB', tag: 'Database' },
  cdn: { fill: 'var(--accent-peach)', badge: 'CDN', tag: 'CDN' },
  lb: { fill: 'var(--accent-peach)', badge: 'LB', tag: 'Load Balancer' },
  queue: { fill: 'var(--accent-lavender)', badge: 'QUEUE', tag: 'Hàng đợi' },
  cache: { fill: 'var(--accent-mint)', badge: 'CACHE', tag: 'Cache' },
  docker: { fill: 'var(--accent-blue)', badge: 'DOCKER', tag: 'Container' },
  attacker: { fill: 'var(--accent-rose)', badge: 'THREAT', tag: 'Tấn công' },
};

export function NodeGlyph({ kind }: { kind: NodeKind }) {
  switch (kind) {
    case 'browser':
      return (
        <g stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-13" y="-10" width="26" height="20" rx="3" />
          <line x1="-13" y1="-4" x2="13" y2="-4" />
          <circle cx="-9" cy="-7" r="1" fill="currentColor" />
          <circle cx="-5.5" cy="-7" r="1" fill="currentColor" />
        </g>
      );
    case 'phone':
      return (
        <g stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round">
          <rect x="-7" y="-12" width="14" height="24" rx="2.5" />
          <line x1="-2.5" y1="8.5" x2="2.5" y2="8.5" />
        </g>
      );
    case 'terminal':
      return (
        <g stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-13" y="-10" width="26" height="20" rx="3" />
          <polyline points="-7,-3 -3,0 -7,3" />
          <line x1="0" y1="3" x2="7" y2="3" />
        </g>
      );
    case 'server':
      return (
        <g stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round">
          <rect x="-12" y="-11" width="24" height="9" rx="2" />
          <rect x="-12" y="2" width="24" height="9" rx="2" />
          <circle cx="-7" cy="-6.5" r="1.2" fill="currentColor" />
          <circle cx="-7" cy="6.5" r="1.2" fill="currentColor" />
          <line x1="2" y1="-6.5" x2="8" y2="-6.5" />
          <line x1="2" y1="6.5" x2="8" y2="6.5" />
        </g>
      );
    case 'router':
    case 'isp':
      return (
        <g stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="0" cy="0" r="11" />
          <path d="M-7,0 L7,0 M0,-7 L0,7" />
          <polyline points="4,-3 7,0 4,3" />
          <polyline points="-4,-3 -7,0 -4,3" />
        </g>
      );
    case 'dns':
      return (
        <g stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round">
          <circle cx="0" cy="0" r="11" />
          <ellipse cx="0" cy="0" rx="5" ry="11" />
          <line x1="-11" y1="0" x2="11" y2="0" />
        </g>
      );
    case 'db':
      return (
        <g stroke="currentColor" strokeWidth="1.8" fill="none">
          <ellipse cx="0" cy="-7" rx="11" ry="4" />
          <path d="M-11,-7 L-11,7 A11,4 0 0,0 11,7 L11,-7" />
          <path d="M-11,0 A11,4 0 0,0 11,0" />
        </g>
      );
    case 'cache':
      return (
        <g stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="2,-12 -9,1 0,1 -2,12 9,-1 0,-1" />
        </g>
      );
    case 'docker':
      return (
        <g stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-11" y="-2" width="6" height="6" rx="1" />
          <rect x="-3" y="-2" width="6" height="6" rx="1" />
          <rect x="5" y="-2" width="6" height="6" rx="1" />
          <rect x="-3" y="-9" width="6" height="6" rx="1" />
          <path d="M-13,5 Q0,13 13,5" />
        </g>
      );
    case 'cdn':
    case 'lb':
    case 'queue':
    case 'attacker':
    default:
      return (
        <g stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-11" y="-11" width="22" height="22" rx="5" />
          <circle cx="0" cy="0" r="4" />
        </g>
      );
  }
}
