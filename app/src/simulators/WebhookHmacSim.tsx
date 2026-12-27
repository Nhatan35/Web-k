import { useMemo, useState } from 'react';
import { RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react';

export interface WebhookCheckResult {
  expectedSig: string;
  receivedSig: string;
  signatureValid: boolean;
  timestampValid: boolean;
  skewSeconds: number;
  httpStatus: 200 | 400 | 401;
  verdict: string;
}

/** Deterministic lightweight HMAC-like hex digest for instant synchronous browser simulation */
export function computeDemoHmac(secret: string, timestamp: number, rawBody: string): string {
  const input = `${secret}|${timestamp}.${rawBody}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hex = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return `${hex(h1)}${hex(h2)}${hex(h1 ^ h2)}${hex(h1 + h2)}`;
}

export function evaluateWebhookHmac(opts: {
  secret: string;
  originalBody: string;
  receivedBody: string;
  sentTimestamp: number;
  nowTimestamp: number;
  maxToleranceSec?: number;
}): WebhookCheckResult {
  const maxTol = opts.maxToleranceSec ?? 300;
  const receivedSig = computeDemoHmac(opts.secret, opts.sentTimestamp, opts.originalBody);
  const expectedSig = computeDemoHmac(opts.secret, opts.sentTimestamp, opts.receivedBody);
  const signatureValid = expectedSig === receivedSig;
  const skewSeconds = Math.abs(opts.nowTimestamp - opts.sentTimestamp);
  const timestampValid = skewSeconds <= maxTol;

  if (!signatureValid) {
    return {
      expectedSig,
      receivedSig,
      signatureValid: false,
      timestampValid,
      skewSeconds,
      httpStatus: 401,
      verdict:
        '401 Unauthorized — Chữ ký HMAC-SHA256 không khớp! Payload đã bị sửa giữa đường hoặc bị giả mạo.',
    };
  }
  if (!timestampValid) {
    return {
      expectedSig,
      receivedSig,
      signatureValid: true,
      timestampValid: false,
      skewSeconds,
      httpStatus: 400,
      verdict: `400 Bad Request — Chữ ký đúng nhưng gói tin quá cũ (${skewSeconds}s > ${maxTol}s)! Đã chặn Replay Attack.`,
    };
  }
  return {
    expectedSig,
    receivedSig,
    signatureValid: true,
    timestampValid: true,
    skewSeconds,
    httpStatus: 200,
    verdict:
      '200 OK — Xác minh thành công (timingSafeEqual khớp 100% & Timestamp hợp lệ). Chốt đơn + ghi Idempotency!',
  };
}

const DEFAULT_BODY = '{"orderId":"ORD-2026-88","amount":500000,"status":"PAID"}';
const SECRET = 'whsec_vnpay_live_9f82a1';
const NOW_TS = 1767225600;

export function WebhookHmacSim() {
  const [receivedBody, setReceivedBody] = useState(DEFAULT_BODY);
  const [ageSec, setAgeSec] = useState(12);

  const res = useMemo(
    () =>
      evaluateWebhookHmac({
        secret: SECRET,
        originalBody: DEFAULT_BODY,
        receivedBody,
        sentTimestamp: NOW_TS - ageSec,
        nowTimestamp: NOW_TS,
      }),
    [receivedBody, ageSec]
  );

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
          {res.httpStatus === 200 ? (
            <ShieldCheck className="w-4 h-4 text-[var(--text-success)]" />
          ) : (
            <ShieldAlert className="w-4 h-4 text-[var(--text-danger)]" />
          )}
          Mô phỏng: Webhook HMAC-SHA256 &amp; Chống Replay Attack
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setReceivedBody('{"orderId":"ORD-2026-88","amount":5000,"status":"PAID"}')}
            className="btn-framed px-2.5 py-1 text-[11px] bg-[var(--accent-rose-soft)] text-[var(--ink-primary)]"
          >
            Thử sửa tiền 500k → 5k
          </button>
          <button
            type="button"
            onClick={() => {
              setReceivedBody(DEFAULT_BODY);
              setAgeSec(620);
            }}
            className="btn-framed px-2.5 py-1 text-[11px] bg-[var(--accent-peach-soft)] text-[var(--ink-primary)]"
          >
            Thử Replay gói cũ 10 phút
          </button>
          <button
            type="button"
            onClick={() => {
              setReceivedBody(DEFAULT_BODY);
              setAgeSec(12);
            }}
            className="btn-framed px-2.5 py-1 text-[11px] bg-[var(--bg-surface)] text-[var(--ink-primary)] inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            Gói chuẩn
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 text-xs">
        <div className="space-y-1.5">
          <label className="block font-mono-ui font-bold text-[var(--ink-muted)] uppercase text-[10px]">
            Raw JSON Body nhận được ở Server (thử sửa 1 ký tự!)
          </label>
          <textarea
            rows={3}
            value={receivedBody}
            onChange={(e) => setReceivedBody(e.target.value)}
            className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-code)] p-2.5 font-mono-ui text-xs text-[var(--ink-primary)] focus:outline-none"
          />
          <label className="block pt-1">
            <span className="font-mono-ui text-[var(--ink-secondary)]">
              Độ trễ Timestamp: <strong className="text-[var(--ink-primary)]">{ageSec} giây</strong> (ngưỡng tối đa 300s)
            </span>
            <input
              type="range"
              min={0}
              max={900}
              step={10}
              value={ageSec}
              onChange={(e) => setAgeSec(Number(e.target.value))}
              className="w-full mt-1"
            />
          </label>
        </div>

        <div className="rounded-xl p-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-mono-ui space-y-2">
          <div>
            <div className="text-[10px] uppercase text-[var(--ink-muted)]">
              X-Signature (Cổng thanh toán ký từ body gốc):
            </div>
            <div className="text-[11px] break-all text-[var(--ink-primary)] mt-0.5">
              {res.receivedSig}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-[var(--ink-muted)]">
              Server tự tính lại HMAC(secret, rawBody):
            </div>
            <div
              className={`text-[11px] break-all mt-0.5 font-bold ${
                res.signatureValid ? 'text-[var(--text-success)]' : 'text-[var(--text-danger)]'
              }`}
            >
              {res.expectedSig}
            </div>
          </div>
        </div>
      </div>

      <div
        className={`rounded-xl p-3.5 border text-xs sm:text-sm font-medium ${
          res.httpStatus === 200
            ? 'bg-[var(--accent-mint-soft)] border-emerald-600 text-[var(--ink-primary)]'
            : 'bg-[var(--accent-rose-soft)] border-rose-600 text-[var(--ink-primary)]'
        }`}
      >
        <strong className="font-mono-ui">Kết quả Backend: </strong>
        {res.verdict}
      </div>
    </div>
  );
}
