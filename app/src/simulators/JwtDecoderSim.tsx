import { useState } from 'react';
import { KeyRound, ShieldAlert, ShieldCheck } from 'lucide-react';

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function JwtDecoderSim() {
  const [role, setRole] = useState<'user' | 'admin'>('user');
  const [tampered, setTampered] = useState(false);

  const headerJson = JSON.stringify({ alg: 'HS256', typ: 'JWT' }, null, 2);
  const originalPayload = JSON.stringify({ sub: 'u_102', name: 'An', role: 'user', exp: 1893456000 }, null, 2);
  const shownPayload = JSON.stringify({ sub: 'u_102', name: 'An', role, exp: 1893456000 }, null, 2);

  const h64 = toBase64Url(headerJson);
  const p64 = toBase64Url(shownPayload);
  // Signature was computed over originalPayload on the server
  const sig = '9xK8vL2mQpR4tW7yZ1bN5cF3dG6hJ0kM';
  const valid = !tampered && shownPayload === originalPayload;

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
          <KeyRound className="w-4 h-4 text-purple-500" />
          Mô phỏng: Giải mã JWT & Thử sửa Payload giả mạo Admin
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => {
              setRole('admin');
              setTampered(true);
            }}
            className="btn-framed px-2.5 py-1 text-[11px] bg-[var(--accent-rose)]"
          >
            Thử sửa role → &quot;admin&quot;
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('user');
              setTampered(false);
            }}
            className="btn-framed px-2.5 py-1 text-[11px] bg-[var(--accent-mint)]"
          >
            Khôi phục Token gốc
          </button>
        </div>
      </div>

      {/* Color-coded JWT string */}
      <div className="p-3 rounded-xl bg-[#0d1117] font-mono-ui text-xs break-all leading-relaxed">
        <span className="text-rose-400">{h64}</span>
        <span className="text-white">.</span>
        <span className="text-purple-400">{p64}</span>
        <span className="text-white">.</span>
        <span className="text-sky-400">{sig}</span>
      </div>

      <div className="grid md:grid-cols-3 gap-2.5 text-xs font-mono-ui">
        <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-x-auto">
          <div className="text-[10px] font-bold text-[var(--text-danger)] mb-1">1. HEADER (Base64URL)</div>
          <pre className="m-0 whitespace-pre-wrap break-all text-[11px] leading-relaxed text-[var(--ink-primary)]">{headerJson}</pre>
        </div>
        <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-x-auto">
          <div className="text-[10px] font-bold text-purple-500 mb-1">2. PAYLOAD (Ai cũng đọc được!)</div>
          <pre className="m-0 whitespace-pre-wrap break-all text-[11px] leading-relaxed text-[var(--ink-primary)]">{shownPayload}</pre>
        </div>
        <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
          <div className="text-[10px] font-bold text-sky-500 mb-1">3. SIGNATURE (HMAC-SHA256)</div>
          <div className="text-[var(--ink-secondary)] font-sans">
            Ký bằng Secret Key chỉ Server biết → sửa 1 ký tự Payload là chữ ký sai ngay!
          </div>
        </div>
      </div>

      <div
        className={`rounded-xl p-3 border text-xs sm:text-sm flex items-center gap-2 ${
          valid
            ? 'bg-[var(--accent-mint-soft)] border-emerald-600'
            : 'bg-[var(--accent-rose-soft)] border-rose-600'
        }`}
      >
        {valid ? (
          <>
            <ShieldCheck className="w-5 h-5 text-[var(--text-success)] shrink-0" />
            <span>
              <strong>✓ CHỮ KÝ HỢP LỆ!</strong> Payload khớp hoàn toàn với chữ ký gốc của Server (<code>role: &quot;user&quot;</code>).
            </span>
          </>
        ) : (
          <>
            <ShieldAlert className="w-5 h-5 text-[var(--text-danger)] shrink-0" />
            <span>
              <strong>✕ INVALID SIGNATURE (401)!</strong> Hacker đã đổi <code>role</code> thành <code>admin</code> nhưng không có Secret Key của Server để ký lại → Server lập tức từ chối!
            </span>
          </>
        )}
      </div>
    </div>
  );
}
