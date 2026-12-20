import { useState } from 'react';
import { AlertTriangle, CheckCircle2, CreditCard, KeyRound, RotateCcw } from 'lucide-react';

export interface PaymentSimResult {
  balanceAfter: number;
  chargesExecuted: number;
  events: string[];
}

export function simulateFlakyPayment(
  initialBalance: number,
  amount: number,
  attempts: number,
  useIdempotencyKey: boolean,
): PaymentSimResult {
  const seenKeys = new Set<string>();
  const key = 'pay-order-8821';
  let balance = initialBalance;
  let chargesExecuted = 0;
  const events: string[] = [];

  for (let i = 1; i <= attempts; i++) {
    const isLast = i === attempts;
    if (useIdempotencyKey) {
      if (seenKeys.has(key)) {
        events.push(
          `Lần thử #${i} (Retry mang Idempotency-Key: ${key}): Server thấy mã đã xử lý → KHÔNG trừ tiền nữa, trả lại biên lai cũ (${isLast ? 'Client nhận 200 OK ✓' : 'phản hồi bị rớt mạng'})`,
        );
      } else {
        seenKeys.add(key);
        balance -= amount;
        chargesExecuted += 1;
        events.push(
          `Lần thử #${i} (Idempotency-Key: ${key}): Server trừ ${amount.toLocaleString('vi-VN')}đ & lưu biên lai vào Redis → ${isLast ? 'Client nhận 200 OK' : 'Mạng 4G rớt đúng lúc trả về! App tưởng lỗi nên Retry...'}`,
        );
      }
    } else {
      balance -= amount;
      chargesExecuted += 1;
      events.push(
        `Lần thử #${i} (KHÔNG có Idempotency-Key): Server tưởng đơn mới → TRỪ THÊM ${amount.toLocaleString('vi-VN')}đ! ${isLast ? 'App nhận 200 OK nhưng ví đã bị trừ oan!' : 'Phản hồi bị rớt mạng → App tự Retry...'}`,
      );
    }
  }

  return { balanceAfter: balance, chargesExecuted, events };
}

export function RetryIdempotencySim() {
  const [useIdempotency, setUseIdempotency] = useState(false);
  const [result, setResult] = useState<PaymentSimResult | null>(null);
  const initialBalance = 2_000_000;
  const amount = 500_000;

  const runSimulation = () => {
    setResult(simulateFlakyPayment(initialBalance, amount, 3, useIdempotency));
  };

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-[var(--text-link)]" />
          Mô phỏng: Retry Storm & Idempotency-Key khi chuyển khoản 500.000đ
        </div>
        <button
          type="button"
          onClick={() => setResult(null)}
          className="px-2 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-mono-ui text-[var(--ink-secondary)] cursor-pointer inline-flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset ví
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 text-xs">
        <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
          <div className="font-mono-ui font-bold text-[var(--ink-primary)]">
            Số dư ví trước khi bấm: {initialBalance.toLocaleString('vi-VN')}đ
          </div>
          <label className="flex items-center gap-2 cursor-pointer font-mono-ui text-[var(--ink-primary)]">
            <input
              type="checkbox"
              checked={useIdempotency}
              onChange={(e) => {
                setUseIdempotency(e.target.checked);
                setResult(null);
              }}
            />
            <KeyRound className="w-3.5 h-3.5 text-[var(--text-link)]" />
            Bật header <code>Idempotency-Key: pay-order-8821</code>
          </label>
          <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed">
            Kịch bản: Bạn bấm chuyển 500.000đ trong thang máy. 2 lần đầu Server đã trừ tiền nhưng gói phản hồi bị đứt giữa đường, nên App tự động gửi lại (Retry) tổng cộng 3 lần.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between font-mono-ui">
            <span className="text-[var(--ink-muted)]">Số dư hiện tại:</span>
            <span
              className={`text-lg font-bold ${
                result
                  ? result.chargesExecuted === 1
                    ? 'text-[var(--text-success)]'
                    : 'text-[var(--text-danger)]'
                  : 'text-[var(--ink-primary)]'
              }`}
            >
              {(result ? result.balanceAfter : initialBalance).toLocaleString('vi-VN')}đ
            </span>
          </div>
          <button
            type="button"
            onClick={runSimulation}
            className="btn-framed px-3 py-2 text-xs bg-[var(--accent-peach)] text-[var(--ink-primary)] font-bold"
          >
            Bấm chuyển 500.000đ (mạng lag → Retry 3 lần)
          </button>
        </div>
      </div>

      {result && (
        <div
          className={`rounded-xl p-4 border space-y-2 ${
            result.chargesExecuted === 1
              ? 'bg-[var(--accent-mint-soft)] border-emerald-600'
              : 'bg-[var(--accent-rose-soft)] border-rose-600'
          }`}
        >
          <div className="flex items-center gap-2 font-mono-ui text-xs font-bold">
            {result.chargesExecuted === 1 ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[var(--text-success)]" />
                <span className="text-[var(--text-success)]">
                  AN TOÀN TUYỆT ĐỐI! Chỉ trừ đúng 1 lần (500.000đ) dù Client Retry 3 lần.
                </span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-[var(--text-danger)]" />
                <span className="text-[var(--text-danger)]">
                  THẢM HỌA DOUBLE-CHARGE! Bị trừ tiền {result.chargesExecuted} lần = {(result.chargesExecuted * amount).toLocaleString('vi-VN')}đ!
                </span>
              </>
            )}
          </div>
          <ol className="list-decimal pl-5 space-y-1 text-xs font-mono-ui text-[var(--ink-primary)]">
            {result.events.map((ev, idx) => (
              <li key={idx}>{ev}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
