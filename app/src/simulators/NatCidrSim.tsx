import { useState } from 'react';
import { Network, ShieldAlert, Trash2 } from 'lucide-react';
import { IsometricNode } from '../diagram/IsometricNode';

export interface CidrInfo {
  prefix: number;
  mask: string;
  totalIps: number;
  usableHosts: number;
  firstHost: string;
  lastHost: string;
  broadcast: string;
}

export function calculateCidr(prefix: number): CidrInfo {
  const safe = Math.max(24, Math.min(30, Math.round(prefix)));
  const hostBits = 32 - safe;
  const totalIps = 2 ** hostBits;
  const usableHosts = Math.max(0, totalIps - 2);
  const lastOctetMask = 256 - totalIps;
  return {
    prefix: safe,
    mask: `255.255.255.${lastOctetMask}`,
    totalIps,
    usableHosts,
    firstHost: `192.168.1.1`,
    lastHost: `192.168.1.${totalIps - 2}`,
    broadcast: `192.168.1.${totalIps - 1}`,
  };
}

interface NatEntry {
  id: number;
  device: string;
  lan: string;
  wan: string;
  dest: string;
}

export function NatCidrSim() {
  const [prefix, setPrefix] = useState(24);
  const [natTable, setNatTable] = useState<NatEntry[]>([]);
  const [nextPort, setNextPort] = useState(60001);
  const [lastAction, setLastAction] = useState<{
    actor: 'laptop' | 'phone' | 'external' | null;
    blocked?: boolean;
    message: string;
  }>({ actor: null, message: 'Bấm một thiết bị để xem Router NAT ghi sổ ánh xạ cổng.' });

  const cidr = calculateCidr(prefix);

  const triggerDevice = (device: 'laptop' | 'phone') => {
    const lanIp = device === 'laptop' ? '192.168.1.10' : '192.168.1.11';
    const lanPort = 51000 + Math.floor(Math.random() * 800);
    const wanPort = nextPort;
    setNextPort((p) => p + 1);
    const entry: NatEntry = {
      id: wanPort,
      device: device === 'laptop' ? 'Laptop' : 'Điện thoại',
      lan: `${lanIp}:${lanPort}`,
      wan: `113.190.45.2:${wanPort}`,
      dest: '143.92.73.10:443',
    };
    setNatTable((prev) => [entry, ...prev].slice(0, 5));
    setLastAction({
      actor: device,
      message: `Router đổi ${entry.lan} → ${entry.wan} rồi gửi tới Shopee; khi phản hồi về :${wanPort}, trả đúng về ${entry.device}!`,
    });
  };

  const triggerExternal = () => {
    setLastAction({
      actor: 'external',
      blocked: true,
      message:
        '✕ BỊ CHẶN TẠI ROUTER! Gói tin lạ gọi tới 113.190.45.2:8888 không có dòng nào khớp trong bảng NAT nên Router loại bỏ ngay.',
    });
  };

  return (
    <div className="space-y-5">
      {/* Part A: Live 3D Isometric NAT Simulator */}
      <div className="card-framed p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
            <Network className="w-4 h-4 text-orange-500" />
            Mô phỏng 1: Bảng dịch NAT (PAT) ở Router nhà bạn
          </div>
          <span className="font-mono-ui text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--accent-peach-soft)] border border-[var(--accent-peach)]">
            Cả nhà dùng chung 1 IP Public
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => triggerDevice('laptop')}
            className="btn-framed px-3 py-1.5 text-xs bg-[var(--accent-blue)]"
          >
            Laptop mở Shopee
          </button>
          <button
            type="button"
            onClick={() => triggerDevice('phone')}
            className="btn-framed px-3 py-1.5 text-xs bg-[var(--accent-mint)]"
          >
            Điện thoại mở Shopee
          </button>
          <button
            type="button"
            onClick={triggerExternal}
            className="btn-framed px-3 py-1.5 text-xs bg-[var(--accent-rose)] inline-flex items-center gap-1"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Người lạ gọi từ Internet
          </button>
          {natTable.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setNatTable([]);
                setLastAction({
                  actor: null,
                  message: 'Đã xóa sạch bảng NAT — mọi kết nối mới sẽ được cấp cổng WAN từ đầu.',
                });
              }}
              className="btn-framed px-2.5 py-1.5 text-xs bg-[var(--bg-surface)] inline-flex items-center gap-1 ml-auto"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Xóa bảng
            </button>
          )}
        </div>

        {/* 3D SVG Stage */}
        <div className="overflow-hidden rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--stage-bg)]">
          <svg viewBox="0 0 880 320" className="w-full h-auto block select-none">
            <defs>
              <pattern id="nat-sim-grid" width="56" height="32" patternUnits="userSpaceOnUse">
                <path d="M 0 16 L 28 0 L 56 16 L 28 32 Z" fill="none" stroke="var(--grid-line)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="880" height="320" fill="url(#nat-sim-grid)" opacity="0.85" />

            {/* Edges */}
            <line
              x1="165"
              y1="88"
              x2="395"
              y2="152"
              stroke={lastAction.actor === 'laptop' ? '#38bdf8' : 'var(--edge-line)'}
              strokeWidth={lastAction.actor === 'laptop' ? 3 : 1.8}
            />
            <line
              x1="165"
              y1="232"
              x2="395"
              y2="168"
              stroke={lastAction.actor === 'phone' ? '#22c55e' : 'var(--edge-line)'}
              strokeWidth={lastAction.actor === 'phone' ? 3 : 1.8}
            />
            <line
              x1="495"
              y1="160"
              x2="705"
              y2="160"
              stroke={
                lastAction.blocked
                  ? '#ef4444'
                  : lastAction.actor
                    ? '#f59e0b'
                    : 'var(--edge-line)'
              }
              strokeWidth={lastAction.actor ? 3 : 1.8}
              strokeDasharray={lastAction.blocked ? '6 4' : undefined}
            />
            {lastAction.blocked && (
              <g transform="translate(595, 160)">
                <circle r="13" fill="#ef4444" />
                <text x="0" y="5" textAnchor="middle" fontSize="14" fontWeight="800" fill="#ffffff">
                  ✕
                </text>
              </g>
            )}

            <g transform="translate(120, 82) scale(0.8) translate(-120, -82)">
              <IsometricNode
                id="nat-lap"
                kind="browser"
                label="Laptop"
                sublabel="192.168.1.10"
                x={120}
                y={82}
                visible
                highlighted={lastAction.actor === 'laptop'}
              />
            </g>
            <g transform="translate(120, 232) scale(0.8) translate(-120, -232)">
              <IsometricNode
                id="nat-ph"
                kind="phone"
                label="Điện thoại"
                sublabel="192.168.1.11"
                x={120}
                y={232}
                visible
                highlighted={lastAction.actor === 'phone'}
              />
            </g>
            <g transform="translate(445, 156) scale(0.88) translate(-445, -156)">
              <IsometricNode
                id="nat-r"
                kind="router"
                label="Router NAT"
                sublabel="WAN: 113.190.45.2"
                x={445}
                y={156}
                visible
                highlighted={lastAction.actor !== null}
                isActivePacketTarget={lastAction.actor !== null && !lastAction.blocked}
              />
            </g>
            <g transform="translate(760, 156) scale(0.84) translate(-760, -156)">
              <IsometricNode
                id="nat-s"
                kind={lastAction.blocked ? 'attacker' : 'server'}
                label={lastAction.blocked ? 'Người lạ' : 'Shopee'}
                sublabel={lastAction.blocked ? 'Gọi vào :8888' : '143.92.73.10:443'}
                x={760}
                y={156}
                visible
                highlighted={lastAction.actor !== null}
              />
            </g>
          </svg>
        </div>

        {/* Status banner */}
        <div
          className={`rounded-lg px-3.5 py-2 border text-xs font-mono-ui ${
            lastAction.blocked
              ? 'bg-[var(--accent-rose-soft)] border-[var(--accent-rose)] text-[var(--text-danger)]'
              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-primary)]'
          }`}
        >
          {lastAction.message}
        </div>

        {/* Live NAT Table */}
        {natTable.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)]">
            <table className="w-full text-left border-collapse text-xs font-mono-ui">
              <thead>
                <tr className="bg-[var(--bg-surface)] border-b border-[var(--border-strong)]">
                  <th className="px-3 py-1.5">Thiết bị</th>
                  <th className="px-3 py-1.5">Nguồn LAN (Private)</th>
                  <th className="px-3 py-1.5">Đổi sang WAN (Public)</th>
                  <th className="px-3 py-1.5">Đích Internet</th>
                </tr>
              </thead>
              <tbody>
                {natTable.map((row) => (
                  <tr key={row.id} className="border-b border-[var(--border-subtle)] last:border-b-0">
                    <td className="px-3 py-1.5 font-semibold">{row.device}</td>
                    <td className="px-3 py-1.5 text-[var(--ink-secondary)]">{row.lan}</td>
                    <td className="px-3 py-1.5 font-bold text-[var(--text-success)]">{row.wan}</td>
                    <td className="px-3 py-1.5 text-[var(--ink-secondary)]">{row.dest}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Part B: Interactive CIDR Subnet Calculator */}
      <div className="card-paper p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
            Mô phỏng 2: Máy tính chia mạng CIDR (192.168.1.0/{cidr.prefix})
          </div>
          <span className="font-mono-ui text-xs font-bold px-2.5 py-0.5 rounded bg-[var(--accent-lavender-soft)] border border-[var(--accent-lavender)]">
            Cấp được: {cidr.usableHosts} thiết bị
          </span>
        </div>

        <div>
          <label className="block font-mono-ui text-xs text-[var(--ink-secondary)] mb-1">
            Kéo để đổi Prefix: <strong>/{cidr.prefix}</strong> (cố định {cidr.prefix} bit đầu, còn {32 - cidr.prefix} bit cho thiết bị)
          </label>
          <input
            type="range"
            min={24}
            max={30}
            step={1}
            value={prefix}
            onChange={(e) => setPrefix(Number(e.target.value))}
            className="w-full accent-purple-500"
          />
          <div className="flex justify-between text-[10px] font-mono-ui text-[var(--ink-muted)]">
            <span>/24 (254 máy)</span>
            <span>/26 (62 máy)</span>
            <span>/28 (14 máy)</span>
            <span>/30 (2 máy)</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono-ui">
          <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <div className="text-[10px] text-[var(--ink-muted)]">SUBNET MASK</div>
            <div className="font-bold mt-0.5">{cidr.mask}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <div className="text-[10px] text-[var(--ink-muted)]">DẢI IP DÙNG ĐƯỢC</div>
            <div className="font-bold mt-0.5">.{1} → .{cidr.totalIps - 2}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <div className="text-[10px] text-[var(--ink-muted)]">BROADCAST</div>
            <div className="font-bold mt-0.5">{cidr.broadcast}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <div className="text-[10px] text-[var(--ink-muted)]">TỔNG ĐỊA CHỈ</div>
            <div className="font-bold mt-0.5">{cidr.totalIps} (trừ 2)</div>
          </div>
        </div>
      </div>
    </div>
  );
}
