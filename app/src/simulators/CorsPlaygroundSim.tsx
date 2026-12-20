import { useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { RichText } from '../components/RichText';

export interface CorsInput {
  frontendOrigin: string;
  method: 'GET' | 'POST' | 'DELETE';
  customAuthHeader: boolean;
  includeCredentials: boolean;
  serverAllowOrigin: string;
  serverAllowCredentials: boolean;
}

export function evaluateCors(input: CorsInput): {
  needsPreflight: boolean;
  allowed: boolean;
  reason: string;
} {
  const needsPreflight = input.method === 'DELETE' || input.customAuthHeader;

  if (input.includeCredentials && input.serverAllowOrigin === '*') {
    return {
      needsPreflight,
      allowed: false,
      reason:
        'BỊ CHẶN! Chuẩn CORS CẤM dùng `Access-Control-Allow-Origin: *` khi gửi kèm Cookie/Credentials. Server bắt buộc phải trả đúng tên origin cụ thể (ví dụ `http://localhost:5173`).',
    };
  }

  const originMatches =
    input.serverAllowOrigin === '*' || input.serverAllowOrigin === input.frontendOrigin;
  if (!originMatches) {
    return {
      needsPreflight,
      allowed: false,
      reason: `BỊ CHẶN! Origin gửi lên là \`${input.frontendOrigin}\`, nhưng Server chỉ cho phép \`${input.serverAllowOrigin || '(trống)'}\`. Trình duyệt chặn JavaScript đọc phản hồi!`,
    };
  }

  if (input.includeCredentials && !input.serverAllowCredentials) {
    return {
      needsPreflight,
      allowed: false,
      reason:
        'BỊ CHẶN! Frontend bật `credentials: "include"` nhưng Server quên trả header `Access-Control-Allow-Credentials: true`.',
    };
  }

  return {
    needsPreflight,
    allowed: true,
    reason: needsPreflight
      ? '✓ CHO QUA! Trình duyệt gửi Preflight `OPTIONS` thành công → sau đó bắn request thật an toàn.'
      : '✓ CHO QUA! Đây là Simple Request (không cần Preflight `OPTIONS`) và Origin khớp quy tắc Server.',
  };
}

export function CorsPlaygroundSim() {
  const [frontendOrigin] = useState('http://localhost:5173');
  const [method, setMethod] = useState<'GET' | 'POST' | 'DELETE'>('DELETE');
  const [customAuthHeader, setCustomAuthHeader] = useState(true);
  const [includeCredentials, setIncludeCredentials] = useState(true);
  const [serverAllowOrigin, setServerAllowOrigin] = useState('*');
  const [serverAllowCredentials, setServerAllowCredentials] = useState(true);

  const res = evaluateCors({
    frontendOrigin,
    method,
    customAuthHeader,
    includeCredentials,
    serverAllowOrigin,
    serverAllowCredentials,
  });

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
          Mô phỏng: CORS Playground (Frontend :5173 → API :3000)
        </div>
        <button
          type="button"
          onClick={() => {
            setServerAllowOrigin('http://localhost:5173');
            setServerAllowCredentials(true);
          }}
          className="btn-framed px-2.5 py-1 text-[11px] bg-[var(--accent-mint)]"
        >
          Sửa cấu hình Server chuẩn
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 text-xs font-mono-ui">
        <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2.5">
          <div className="font-bold text-[var(--ink-primary)]">Phía Frontend ({frontendOrigin})</div>
          <div className="flex items-center gap-2">
            <span>Method:</span>
            {(['GET', 'POST', 'DELETE'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={`px-2 py-0.5 rounded border cursor-pointer ${
                  method === m ? 'bg-[var(--accent-blue)] border-[var(--border-strong)] font-bold' : 'bg-[var(--bg-card)] border-[var(--border-subtle)]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={customAuthHeader} onChange={(e) => setCustomAuthHeader(e.target.checked)} />
            Gửi header <code>Authorization</code>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={includeCredentials} onChange={(e) => setIncludeCredentials(e.target.checked)} />
            Gửi Cookie (<code>credentials: include</code>)
          </label>
        </div>

        <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2.5">
          <div className="font-bold text-[var(--ink-primary)]">Cấu hình API Server (:3000)</div>
          <div>
            <div className="text-[11px] text-[var(--ink-muted)] mb-1">Access-Control-Allow-Origin:</div>
            <select
              value={serverAllowOrigin}
              onChange={(e) => setServerAllowOrigin(e.target.value)}
              className="w-full px-2 py-1 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-xs text-[var(--ink-primary)]"
            >
              <option value="*">* (Mọi tên miền)</option>
              <option value="http://localhost:5173">http://localhost:5173</option>
              <option value="https://shop.vn">https://shop.vn (Khác origin)</option>
              <option value="">(Không gửi header này)</option>
            </select>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={serverAllowCredentials} onChange={(e) => setServerAllowCredentials(e.target.checked)} />
            <code>Access-Control-Allow-Credentials: true</code>
          </label>
        </div>
      </div>

      <div
        className={`rounded-xl p-3.5 border text-xs sm:text-sm flex items-start gap-2.5 ${
          res.allowed
            ? 'bg-[var(--accent-mint-soft)] border-emerald-600'
            : 'bg-[var(--accent-rose-soft)] border-rose-600'
        }`}
      >
        {res.allowed ? (
          <ShieldCheck className="w-5 h-5 shrink-0 text-[var(--text-success)] mt-0.5" />
        ) : (
          <ShieldAlert className="w-5 h-5 shrink-0 text-[var(--text-danger)] mt-0.5" />
        )}
        <div className="space-y-1">
          <div className="font-mono-ui text-[11px] font-bold">
            Preflight OPTIONS: {res.needsPreflight ? 'CÓ (2 request)' : 'KHÔNG (Simple Request)'}
          </div>
          <div>
            <RichText text={res.reason} interactive={false} />
          </div>
        </div>
      </div>
    </div>
  );
}
