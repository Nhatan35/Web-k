import { useState } from 'react';
import { Lock, RotateCcw, ShieldAlert } from 'lucide-react';
import { IsometricNode } from '../diagram/IsometricNode';

export interface TlsStep {
  step: number;
  dir: 'C→S' | 'S→C' | 'LOCAL';
  label: string;
  detail: string;
  failed?: boolean;
}

export function simulateTls13(fakeCertAttack: boolean): {
  steps: TlsStep[];
  secureEstablished: boolean;
} {
  const steps: TlsStep[] = [
    {
      step: 1,
      dir: 'C→S',
      label: 'ClientHello + SNI + KeyShare',
      detail: 'Trình duyệt báo tên miền `vietcombank.com.vn` (SNI) và gửi sẵn nửa khóa công khai ECDHE.',
    },
    {
      step: 2,
      dir: 'S→C',
      label: fakeCertAttack
        ? 'ServerHello + Chứng chỉ GIẢ (tự ký)'
        : 'ServerHello + Chứng chỉ CA + KeyShare + Finished',
      detail: fakeCertAttack
        ? 'Kẻ tấn công Wi-Fi giả làm ngân hàng và gửi chứng chỉ không có chữ ký của CA tin cậy!'
        : 'Server gửi nửa khóa còn lại + chứng chỉ số do DigiCert ký + chữ ký xác nhận.',
      failed: fakeCertAttack,
    },
  ];

  if (fakeCertAttack) {
    steps.push({
      step: 3,
      dir: 'LOCAL',
      label: '✕ CHẶN KẾT NỐI: ERR_CERT_AUTHORITY_INVALID',
      detail:
        'Trình duyệt đối chiếu với danh sách Root CA cài sẵn → chữ ký KHÔNG KHỚP → ngắt kết nối ngay lập tức trước khi gửi mật khẩu!',
      failed: true,
    });
    return { steps, secureEstablished: false };
  }

  steps.push(
    {
      step: 3,
      dir: 'LOCAL',
      label: '✓ Xác minh chuỗi tin cậy CA & Tự tính khóa phiên AES-256',
      detail: 'Chữ ký CA hợp lệ! Hai bên cùng tính ra chung 1 khóa bí mật đối xứng mà kẻ nghe lén không giải nổi.',
    },
    {
      step: 4,
      dir: 'C→S',
      label: 'Finished + HTTP GET / (ĐÃ MÃ HÓA 🔒)',
      detail: 'Hoàn tất TLS 1.3 chỉ trong đúng 1 RTT — dữ liệu bắt đầu truyền an toàn!',
    }
  );
  return { steps, secureEstablished: true };
}

export function TlsHandshakeSim() {
  const [mitm, setMitm] = useState(false);
  const [shownCount, setShownCount] = useState(0);

  const sim = simulateTls13(mitm);
  const shown = sim.steps.slice(0, shownCount);
  const isDone = shownCount >= sim.steps.length;

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
          <Lock className="w-4 h-4 text-emerald-500" />
          Mô phỏng trực quan: Bắt tay TLS 1.3 (1-RTT) & Kiểm tra Chứng chỉ số
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-mono-ui px-2.5 py-1 rounded-lg bg-[var(--accent-rose-soft)] border border-[var(--accent-rose)] cursor-pointer">
          <input
            type="checkbox"
            checked={mitm}
            onChange={(e) => {
              setMitm(e.target.checked);
              setShownCount(0);
            }}
          />
          <ShieldAlert className="w-3.5 h-3.5 text-[var(--text-danger)]" />
          Giả lập Wi-Fi giả mạo (MITM)
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={isDone}
          onClick={() => setShownCount((c) => Math.min(sim.steps.length, c + 1))}
          className="btn-framed px-3.5 py-1.5 text-xs bg-[var(--accent-mint)]"
        >
          {shownCount === 0 ? 'Bắt đầu TLS 1.3 →' : isDone ? 'Đã xong' : 'Bước tiếp theo →'}
        </button>
        <button
          type="button"
          disabled={isDone}
          onClick={() => setShownCount(sim.steps.length)}
          className="btn-framed px-3 py-1.5 text-xs bg-[var(--bg-surface)]"
        >
          Chạy hết
        </button>
        <button
          type="button"
          onClick={() => setShownCount(0)}
          className="btn-framed p-1.5 text-xs bg-[var(--bg-surface)]"
          title="Chạy lại"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3D Isometric + Sequence Stage */}
      <div className="overflow-hidden rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--stage-bg)]">
        <svg viewBox="0 0 860 320" className="w-full h-auto block select-none">
          <defs>
            <pattern id="tls-grid" width="56" height="32" patternUnits="userSpaceOnUse">
              <path d="M 0 16 L 28 0 L 56 16 L 28 32 Z" fill="none" stroke="var(--grid-line)" strokeWidth="1" />
            </pattern>
            <marker id="tls-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="currentColor" />
            </marker>
          </defs>
          <rect width="860" height="320" fill="url(#tls-grid)" opacity="0.85" />

          <line x1="180" y1="138" x2="180" y2="306" stroke="var(--edge-line)" strokeWidth="2" strokeDasharray="6 5" />
          <line x1="680" y1="138" x2="680" y2="306" stroke="var(--edge-line)" strokeWidth="2" strokeDasharray="6 5" />

          <g transform="scale(0.84) translate(34, 10)">
            <IsometricNode
              id="tls-c"
              kind="browser"
              label="Chrome"
              sublabel="Có sẵn Root CA"
              x={180}
              y={58}
              visible
              highlighted={shownCount > 0}
            />
          </g>
          <g transform="scale(0.84) translate(130, 10)">
            <IsometricNode
              id="tls-s"
              kind={mitm ? 'attacker' : 'server'}
              label={mitm ? 'Wi-Fi Giả mạo' : 'Vietcombank'}
              sublabel={mitm ? 'Chứng chỉ tự ký ✕' : 'DigiCert CA ✓'}
              x={680}
              y={58}
              visible
              highlighted={shownCount >= 2}
              isActivePacketTarget={isDone && sim.secureEstablished}
            />
          </g>

          {shown.map((st, i) => {
            const y = 160 + i * 38;
            const color = st.failed ? '#ef4444' : st.dir === 'S→C' ? '#a855f7' : '#22c55e';
            if (st.dir === 'LOCAL') {
              return (
                <g key={st.step}>
                  <rect
                    x="150"
                    y={y - 13}
                    width="560"
                    height="25"
                    rx="12"
                    fill="var(--pill-bg)"
                    stroke={color}
                    strokeWidth="1.8"
                  />
                  <text
                    x="430"
                    y={y + 3}
                    textAnchor="middle"
                    className="font-mono-ui"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="var(--ink-primary)"
                  >
                    {st.label}
                  </text>
                </g>
              );
            }
            const fromX = st.dir === 'C→S' ? 186 : 674;
            const toX = st.dir === 'C→S' ? 674 : 186;
            return (
              <g key={st.step} color={color}>
                <line
                  x1={fromX}
                  y1={y}
                  x2={toX}
                  y2={y}
                  stroke={color}
                  strokeWidth="2.6"
                  markerEnd="url(#tls-arr)"
                />
                <rect
                  x={430 - Math.min(st.label.length * 3.6 + 14, 195)}
                  y={y - 22}
                  width={Math.min(st.label.length * 7.2 + 28, 390)}
                  height="18"
                  rx="9"
                  fill="var(--pill-bg)"
                  stroke={color}
                  strokeWidth="1.3"
                />
                <text
                  x="430"
                  y={y - 9.5}
                  textAnchor="middle"
                  className="font-mono-ui"
                  fontSize="10"
                  fontWeight="700"
                  fill="var(--ink-primary)"
                >
                  {st.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {shown.length > 0 && (
        <div
          className={`rounded-lg px-3.5 py-2.5 border text-xs font-mono-ui ${
            shown[shown.length - 1].failed
              ? 'bg-[var(--accent-rose-soft)] border-rose-600 text-[var(--text-danger)]'
              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-primary)]'
          }`}
        >
          <strong>Bước {shown[shown.length - 1].step}:</strong> {shown[shown.length - 1].detail}
        </div>
      )}
    </div>
  );
}
