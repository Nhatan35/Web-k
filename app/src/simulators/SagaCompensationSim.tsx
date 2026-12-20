import { useState } from 'react';
import { RotateCcw, Undo2, Workflow } from 'lucide-react';

export interface SagaEvent {
  step: string;
  action: 'do' | 'fail' | 'compensate';
}

export interface SagaResult {
  events: SagaEvent[];
  completed: string[];
  compensated: string[];
  failedStep: string | null;
  success: boolean;
}

/** Run steps in order; if step at index failAt fails, compensate completed steps in reverse. */
export function runSaga(steps: string[], failAt: number | null): SagaResult {
  const events: SagaEvent[] = [];
  const completed: string[] = [];
  let failedStep: string | null = null;
  for (let i = 0; i < steps.length; i++) {
    if (failAt === i) {
      events.push({ step: steps[i], action: 'fail' });
      failedStep = steps[i];
      break;
    }
    events.push({ step: steps[i], action: 'do' });
    completed.push(steps[i]);
  }
  const compensated: string[] = [];
  if (failedStep !== null) {
    for (let i = completed.length - 1; i >= 0; i--) {
      events.push({ step: completed[i], action: 'compensate' });
      compensated.push(completed[i]);
    }
  }
  return { events, completed, compensated, failedStep, success: failedStep === null };
}

const STEPS = ['Tạo đơn hàng', 'Thanh toán', 'Trừ kho', 'Giao hàng'];
const COMP: Record<string, string> = {
  'Tạo đơn hàng': 'Huỷ đơn',
  'Thanh toán': 'Hoàn tiền',
  'Trừ kho': 'Trả hàng về kho',
  'Giao hàng': 'Huỷ vận đơn',
};

export function SagaCompensationSim() {
  const [failAt, setFailAt] = useState<number | null>(2);
  const result = runSaga(STEPS, failAt);

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] flex items-center gap-2">
          <Workflow className="w-4 h-4 text-[var(--text-link)]" />
          Mô phỏng: Saga — Bù trừ khi một bước thất bại
        </div>
        <button
          type="button"
          onClick={() => setFailAt(null)}
          className="px-2 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-mono-ui text-[var(--ink-secondary)] cursor-pointer inline-flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Không lỗi
        </button>
      </div>

      <div className="font-mono-ui text-xs text-[var(--ink-secondary)]">Bấm vào một bước để làm nó thất bại:</div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {STEPS.map((s, i) => {
          const isFail = failAt === i;
          const isDone = result.completed.includes(s);
          return (
            <button
              key={s}
              type="button"
              onClick={() => setFailAt(isFail ? null : i)}
              className={`p-3 rounded-xl border text-xs font-mono-ui text-left cursor-pointer ${
                isFail
                  ? 'bg-[var(--accent-rose-soft)] border-rose-600 text-[var(--text-danger)]'
                  : isDone
                    ? 'bg-[var(--accent-mint-soft)] border-emerald-600 text-[var(--text-success)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-muted)]'
              }`}
            >
              <div className="font-bold">
                T{i + 1}: {s}
              </div>
              <div>{isFail ? '✗ Thất bại' : isDone ? '✓ Hoàn tất' : '— Chưa chạy'}</div>
            </button>
          );
        })}
      </div>

      <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono-ui text-xs space-y-1">
        {result.events.map((e, idx) => (
          <div
            key={idx}
            className={
              e.action === 'do'
                ? 'text-[var(--text-success)]'
                : e.action === 'fail'
                  ? 'text-[var(--text-danger)] font-bold'
                  : 'text-[var(--text-link)] flex items-center gap-1'
            }
          >
            {e.action === 'compensate' && <Undo2 className="w-3.5 h-3.5 inline" />}
            {e.action === 'do' && `▶ ${e.step}`}
            {e.action === 'fail' && `✗ ${e.step} thất bại!`}
            {e.action === 'compensate' && `Bù trừ: ${COMP[e.step]} (cho “${e.step}”)`}
          </div>
        ))}
        <div className="pt-1 font-bold text-[var(--ink-primary)]">
          {result.success
            ? 'Saga thành công — mọi bước đã commit.'
            : 'Saga bị huỷ — hệ thống trở về trạng thái nhất quán nhờ bù trừ ngược thứ tự.'}
        </div>
      </div>
    </div>
  );
}
