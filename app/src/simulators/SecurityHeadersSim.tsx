import { useMemo, useState } from 'react';
import { Shield, ShieldAlert, ShieldCheck } from 'lucide-react';

export interface SecurityHeadersConfig {
  hsts: boolean;
  csp: boolean;
  frameDeny: boolean;
  noSniff: boolean;
  referrerStrict: boolean;
}

export interface SecurityAuditResult {
  score: number;
  grade: 'A+' | 'B' | 'C' | 'F';
  attacks: { name: string; blocked: boolean; detail: string }[];
}

export function evaluateSecurityHeaders(cfg: SecurityHeadersConfig): SecurityAuditResult {
  const attacks = [
    {
      name: 'SSL Stripping (Hạ cấp xuống http:// ở Wi-Fi quán cà phê)',
      blocked: cfg.hsts,
      detail: cfg.hsts
        ? 'Bị chặn bởi Strict-Transport-Security (HSTS) — trình duyệt tự ép HTTPS.'
        : 'LỌT QUA! Trình duyệt gửi request HTTP đầu tiên có thể bị nghe lén.',
    },
    {
      name: 'XSS chèn <script> lạ / gửi trộm token ra domain hacker',
      blocked: cfg.csp,
      detail: cfg.csp
        ? 'Bị chặn bởi Content-Security-Policy (chỉ cho phép script có nonce hợp lệ).'
        : 'LỌT QUA! Mã độc JS tự do chạy và gọi fetch() ra máy chủ kẻ tấn công.',
    },
    {
      name: 'Clickjacking (Nhúng trang ngân hàng vào <iframe> tàng hình)',
      blocked: cfg.frameDeny,
      detail: cfg.frameDeny
        ? "Bị chặn bởi CSP frame-ancestors 'none' / X-Frame-Options: DENY."
        : 'LỌT QUA! Kẻ gian nhúng nút Chuyển tiền vào trang nhận quà giả.',
    },
    {
      name: 'MIME Sniffing (Upload ảnh .jpg chứa mã HTML/JS độc hại)',
      blocked: cfg.noSniff,
      detail: cfg.noSniff
        ? 'Bị chặn bởi X-Content-Type-Options: nosniff.'
        : 'LỌT QUA! Trình duyệt có thể tự đoán file ảnh thành HTML và chạy script.',
    },
    {
      name: 'Rò rỉ URL nhạy cảm (/reset?token=...) qua header Referer',
      blocked: cfg.referrerStrict,
      detail: cfg.referrerStrict
        ? 'Bị chặn bởi Referrer-Policy: strict-origin-when-cross-origin.'
        : 'LỌT QUA! Đường dẫn đầy đủ chứa token bị gửi kèm khi bấm link ngoài.',
    },
  ];
  const passed = attacks.filter((a) => a.blocked).length;
  const score = passed * 20;
  const grade = score === 100 ? 'A+' : score >= 80 ? 'B' : score >= 40 ? 'C' : 'F';
  return { score, grade, attacks };
}

export function SecurityHeadersSim() {
  const [cfg, setCfg] = useState<SecurityHeadersConfig>({
    hsts: true,
    csp: false,
    frameDeny: false,
    noSniff: true,
    referrerStrict: false,
  });

  const audit = useMemo(() => evaluateSecurityHeaders(cfg), [cfg]);

  const toggle = (k: keyof SecurityHeadersConfig) =>
    setCfg((prev) => ({ ...prev, [k]: !prev[k] }));

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
          <Shield className="w-4 h-4 text-[var(--text-link)]" />
          Mô phỏng: OWASP Security Headers Guard (Kiểm thử 5 đòn tấn công)
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`font-mono-ui text-xs font-bold px-2.5 py-1 rounded-full border ${
              audit.grade === 'A+'
                ? 'bg-[var(--accent-mint-soft)] border-emerald-600 text-[var(--text-success)]'
                : 'bg-[var(--accent-rose-soft)] border-rose-600 text-[var(--text-danger)]'
            }`}
          >
            Điểm: {audit.score}/100 (Hạng {audit.grade})
          </span>
          <button
            type="button"
            onClick={() =>
              setCfg({ hsts: true, csp: true, frameDeny: true, noSniff: true, referrerStrict: true })
            }
            className="btn-framed px-2.5 py-1 text-[11px] bg-[var(--accent-mint)] text-[var(--ink-primary)]"
          >
            Bật chuẩn A+
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs font-mono-ui">
        {[
          { key: 'hsts' as const, label: 'Strict-Transport-Security (HSTS)' },
          { key: 'csp' as const, label: 'Content-Security-Policy (CSP)' },
          { key: 'frameDeny' as const, label: "frame-ancestors 'none' / DENY" },
          { key: 'noSniff' as const, label: 'X-Content-Type-Options: nosniff' },
          { key: 'referrerStrict' as const, label: 'Referrer-Policy: strict-origin...' },
        ].map((item) => (
          <label
            key={item.key}
            className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition ${
              cfg[item.key]
                ? 'bg-[var(--accent-mint-soft)] border-emerald-600/60 text-[var(--ink-primary)] font-semibold'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
            }`}
          >
            <input
              type="checkbox"
              checked={cfg[item.key]}
              onChange={() => toggle(item.key)}
            />
            <span className="truncate">{item.label}</span>
          </label>
        ))}
      </div>

      <div className="space-y-2">
        {audit.attacks.map((a) => (
          <div
            key={a.name}
            className={`rounded-lg p-3 border text-xs flex items-start gap-2.5 ${
              a.blocked
                ? 'bg-[var(--accent-mint-soft)] border-emerald-600/50'
                : 'bg-[var(--accent-rose-soft)] border-rose-600/60'
            }`}
          >
            {a.blocked ? (
              <ShieldCheck className="w-4 h-4 shrink-0 text-[var(--text-success)] mt-0.5" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0 text-[var(--text-danger)] mt-0.5" />
            )}
            <div className="space-y-0.5">
              <div className="font-bold text-[var(--ink-primary)]">{a.name}</div>
              <div className="text-[var(--ink-secondary)]">{a.detail}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
