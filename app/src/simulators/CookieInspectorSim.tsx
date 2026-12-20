import { useState } from 'react';
import { Cookie, ShieldAlert, ShieldCheck } from 'lucide-react';
import { RichText } from '../components/RichText';

export interface CookieFlags {
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'Strict' | 'Lax' | 'None';
  maxAge: number;
}

export interface CookieAuditResult {
  header: string;
  xssSafe: boolean;
  httpSniffSafe: boolean;
  csrfPostSafe: boolean;
  csrfLinkSent: boolean;
}

export function evaluateCookieSecurity(flags: CookieFlags): CookieAuditResult {
  const parts = [`sid=s_9f82a1`, `Path=/`, `Max-Age=${flags.maxAge}`];
  if (flags.httpOnly) parts.push('HttpOnly');
  if (flags.secure) parts.push('Secure');
  parts.push(`SameSite=${flags.sameSite}`);

  return {
    header: `Set-Cookie: ${parts.join('; ')}`,
    xssSafe: flags.httpOnly,
    httpSniffSafe: flags.secure,
    csrfPostSafe: flags.sameSite === 'Strict' || flags.sameSite === 'Lax',
    csrfLinkSent: flags.sameSite !== 'Strict',
  };
}

export function CookieInspectorSim() {
  const [flags, setFlags] = useState<CookieFlags>({
    httpOnly: false,
    secure: false,
    sameSite: 'None',
    maxAge: 3600,
  });

  const audit = evaluateCookieSecurity(flags);

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
          <Cookie className="w-4 h-4 text-amber-500" />
          Mô phỏng: Thử nghiệm cờ bảo mật Cookie (HttpOnly · Secure · SameSite)
        </div>
        <button
          type="button"
          onClick={() =>
            setFlags({ httpOnly: true, secure: true, sameSite: 'Lax', maxAge: 86400 })
          }
          className="btn-framed px-2.5 py-1 text-[11px] bg-[var(--accent-mint)]"
        >
          Áp dụng chuẩn an toàn
        </button>
      </div>

      {/* Controls */}
      <div className="grid sm:grid-cols-3 gap-3 text-xs font-mono-ui">
        <label className="flex items-center gap-2 p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] cursor-pointer">
          <input
            type="checkbox"
            checked={flags.httpOnly}
            onChange={(e) => setFlags((f) => ({ ...f, httpOnly: e.target.checked }))}
          />
          <div>
            <div className="font-bold text-[var(--ink-primary)]">HttpOnly</div>
            <div className="text-[10px] text-[var(--ink-muted)]">Cấm JS đọc document.cookie</div>
          </div>
        </label>

        <label className="flex items-center gap-2 p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] cursor-pointer">
          <input
            type="checkbox"
            checked={flags.secure}
            onChange={(e) => setFlags((f) => ({ ...f, secure: e.target.checked }))}
          />
          <div>
            <div className="font-bold text-[var(--ink-primary)]">Secure</div>
            <div className="text-[10px] text-[var(--ink-muted)]">Chỉ gửi qua HTTPS</div>
          </div>
        </label>

        <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
          <div className="font-bold text-[var(--ink-primary)] mb-1">SameSite</div>
          <select
            value={flags.sameSite}
            onChange={(e) =>
              setFlags((f) => ({ ...f, sameSite: e.target.value as CookieFlags['sameSite'] }))
            }
            className="w-full px-2 py-1 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-xs text-[var(--ink-primary)]"
          >
            <option value="Strict">Strict (Chặt nhất)</option>
            <option value="Lax">Lax (Khuyên dùng cho web)</option>
            <option value="None">None (Gửi cả liên trang)</option>
          </select>
        </div>
      </div>

      {/* Generated Set-Cookie header */}
      <pre className="p-3 rounded-lg bg-[#0d1117] text-emerald-300 font-mono-ui text-xs overflow-x-auto m-0">
        {audit.header}
      </pre>

      {/* 3 Live Attack Tests */}
      <div className="grid md:grid-cols-3 gap-3 text-xs">
        <div
          className={`p-3.5 rounded-xl border space-y-1.5 ${
            audit.xssSafe
              ? 'bg-[var(--accent-mint-soft)] border-emerald-600'
              : 'bg-[var(--accent-rose-soft)] border-rose-600'
          }`}
        >
          <div className="flex items-center gap-1.5 font-mono-ui font-bold">
            {audit.xssSafe ? (
              <ShieldCheck className="w-4 h-4 text-[var(--text-success)]" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-[var(--text-danger)]" />
            )}
            <span>1. Script XSS đọc Cookie</span>
          </div>
          <p className="text-[var(--ink-secondary)] leading-relaxed">
            <RichText
              text={
                audit.xssSafe
                  ? '✓ AN TOÀN: `document.cookie` trả rỗng — kẻ tấn công XSS không lấy được `sid`!'
                  : '✕ LỘ PHIÊN: `document.cookie` lộ ngay `sid=s_9f82a1`, hacker chiếm tài khoản!'
              }
            />
          </p>
        </div>

        <div
          className={`p-3.5 rounded-xl border space-y-1.5 ${
            audit.httpSniffSafe
              ? 'bg-[var(--accent-mint-soft)] border-emerald-600'
              : 'bg-[var(--accent-rose-soft)] border-rose-600'
          }`}
        >
          <div className="flex items-center gap-1.5 font-mono-ui font-bold">
            {audit.httpSniffSafe ? (
              <ShieldCheck className="w-4 h-4 text-[var(--text-success)]" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-[var(--text-danger)]" />
            )}
            <span>2. Bị hạ xuống http:// thường</span>
          </div>
          <p className="text-[var(--ink-secondary)] leading-relaxed">
            {audit.httpSniffSafe
              ? '✓ AN TOÀN: Trình duyệt từ chối gửi Cookie qua đường HTTP không mã hóa.'
              : '✕ NGUY HIỂM: Cookie bị gửi dạng chữ trần qua Wi-Fi quán cà phê!'}
          </p>
        </div>

        <div
          className={`p-3.5 rounded-xl border space-y-1.5 ${
            audit.csrfPostSafe
              ? 'bg-[var(--accent-mint-soft)] border-emerald-600'
              : 'bg-[var(--accent-rose-soft)] border-rose-600'
          }`}
        >
          <div className="flex items-center gap-1.5 font-mono-ui font-bold">
            {audit.csrfPostSafe ? (
              <ShieldCheck className="w-4 h-4 text-[var(--text-success)]" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-[var(--text-danger)]" />
            )}
            <span>3. Form giả mạo CSRF từ web lạ</span>
          </div>
          <p className="text-[var(--ink-secondary)] leading-relaxed">
            {audit.csrfPostSafe
              ? `✓ CHẶN CSRF POST: Trình duyệt không đính kèm Cookie cho POST liên trang (${
                  audit.csrfLinkSent ? 'nhưng bấm link GET từ Google vẫn giữ đăng nhập' : 'kể cả bấm link từ ngoài cũng không gửi'
                }).`
              : '✕ DỄ BỊ CSRF: Web lừa đảo tự submit form chuyển tiền và trình duyệt vẫn đính kèm Cookie của bạn!'}
          </p>
        </div>
      </div>
    </div>
  );
}
