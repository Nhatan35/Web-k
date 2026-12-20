import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Inbox, Play, Plus, RotateCcw } from 'lucide-react';

export interface QueueJob {
  id: string;
  payload: string;
  poison: boolean;
  attempts: number;
}

export interface QueueState {
  pending: QueueJob[];
  completed: QueueJob[];
  dlq: QueueJob[];
  maxRetries: number;
  lastEvent: string;
}

export function createInitialQueueState(maxRetries = 3): QueueState {
  return {
    pending: [
      { id: 'job-1', payload: 'Gửi email xác nhận đơn #101', poison: false, attempts: 0 },
      { id: 'job-2', payload: 'Xuất hóa đơn PDF (JSON lỗi định dạng)', poison: true, attempts: 0 },
      { id: 'job-3', payload: 'Bắn thông báo Push đơn #102', poison: false, attempts: 0 },
    ],
    completed: [],
    dlq: [],
    maxRetries,
    lastEvent: 'Hàng đợi có 3 việc (trong đó job-2 là poison message luôn lỗi). Bấm "Worker xử lý 1 bước" để xem!',
  };
}

export function processQueueTick(state: QueueState): QueueState {
  if (state.pending.length === 0) {
    return { ...state, lastEvent: 'Hàng đợi chính đang trống — thêm việc mới để tiếp tục.' };
  }
  const [head, ...rest] = state.pending;
  const updated: QueueJob = { ...head, attempts: head.attempts + 1 };

  if (!updated.poison) {
    return {
      ...state,
      pending: rest,
      completed: [...state.completed, updated],
      lastEvent: `✓ Worker xử lý xong ${updated.id} (lần ${updated.attempts}) → ACK xóa khỏi hàng đợi.`,
    };
  }

  if (updated.attempts >= state.maxRetries) {
    return {
      ...state,
      pending: rest,
      dlq: [...state.dlq, updated],
      lastEvent: `☠ ${updated.id} lỗi đủ ${state.maxRetries}/${state.maxRetries} lần → Đẩy sang Dead-Letter Queue (DLQ) để không chặn các việc khác!`,
    };
  }

  return {
    ...state,
    pending: [...rest, updated],
    lastEvent: `⚠ ${updated.id} thất bại lần ${updated.attempts}/${state.maxRetries} → Đưa lại cuối hàng đợi để Retry.`,
  };
}

export function QueueDlqSim() {
  const [qState, setQState] = useState<QueueState>(() => createInitialQueueState(3));
  const [seq, setSeq] = useState(4);

  const enqueue = (poison: boolean) => {
    const id = `job-${seq}`;
    setSeq((s) => s + 1);
    setQState((prev) => ({
      ...prev,
      pending: [
        ...prev.pending,
        {
          id,
          payload: poison ? `Webhook đối tác chết (${id})` : `Gửi SMS OTP (${id})`,
          poison,
          attempts: 0,
        },
      ],
      lastEvent: `+ Producer đẩy ${id} (${poison ? 'việc lỗi' : 'việc thường'}) vào hàng đợi.`,
    }));
  };

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] flex items-center gap-2">
          <Inbox className="w-4 h-4 text-[var(--text-link)]" />
          Mô phỏng: Message Queue + Retry + Dead-Letter Queue (DLQ)
        </div>
        <button
          type="button"
          onClick={() => {
            setQState(createInitialQueueState(3));
            setSeq(4);
          }}
          className="px-2 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-mono-ui text-[var(--ink-secondary)] cursor-pointer inline-flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Đặt lại
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setQState((s) => processQueueTick(s))}
          className="btn-framed px-3 py-1.5 text-xs bg-[var(--accent-mint)] text-[var(--ink-primary)] inline-flex items-center gap-1.5 font-bold"
        >
          <Play className="w-3.5 h-3.5" />
          Worker xử lý 1 bước
        </button>
        <button
          type="button"
          onClick={() => enqueue(false)}
          className="btn-framed px-3 py-1.5 text-xs bg-[var(--accent-blue)] text-[var(--ink-primary)] inline-flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" />
          Thêm việc thường
        </button>
        <button
          type="button"
          onClick={() => enqueue(true)}
          className="btn-framed px-3 py-1.5 text-xs bg-[var(--accent-rose)] text-[var(--ink-primary)] inline-flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" />
          Thêm việc lỗi (Poison)
        </button>
      </div>

      {/* 3 Queues */}
      <div className="grid md:grid-cols-3 gap-3 text-xs font-mono-ui">
        <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
          <div className="font-bold text-[var(--ink-primary)]">
            1. Hàng đợi chính ({qState.pending.length})
          </div>
          {qState.pending.length === 0 ? (
            <div className="text-[11px] text-[var(--ink-muted)] italic">Trống</div>
          ) : (
            qState.pending.map((j) => (
              <div
                key={j.id}
                className={`p-2 rounded-lg border text-[11px] ${
                  j.poison
                    ? 'bg-[var(--accent-peach-soft)] border-[var(--accent-peach)]'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
                }`}
              >
                <div className="font-bold">
                  {j.id} {j.attempts > 0 ? `(retry ${j.attempts}/${qState.maxRetries})` : ''}
                </div>
                <div className="font-sans text-[var(--ink-secondary)]">{j.payload}</div>
              </div>
            ))
          )}
        </div>

        <div className="p-3 rounded-xl bg-[var(--accent-mint-soft)] border border-emerald-600/40 space-y-2">
          <div className="font-bold text-[var(--text-success)] flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            2. Đã xong / ACK ({qState.completed.length})
          </div>
          {qState.completed.length === 0 ? (
            <div className="text-[11px] text-[var(--ink-muted)] italic">Chưa có</div>
          ) : (
            qState.completed.map((j) => (
              <div key={j.id} className="p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px]">
                <div className="font-bold">{j.id}</div>
                <div className="font-sans text-[var(--ink-secondary)]">{j.payload}</div>
              </div>
            ))
          )}
        </div>

        <div className="p-3 rounded-xl bg-[var(--accent-rose-soft)] border border-rose-600/40 space-y-2">
          <div className="font-bold text-[var(--text-danger)] flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            3. Dead-Letter Queue ({qState.dlq.length})
          </div>
          {qState.dlq.length === 0 ? (
            <div className="text-[11px] text-[var(--ink-muted)] italic">Chưa có tin lỗi</div>
          ) : (
            qState.dlq.map((j) => (
              <div key={j.id} className="p-2 rounded-lg bg-[var(--bg-card)] border border-rose-500/40 text-[11px]">
                <div className="font-bold text-[var(--text-danger)]">
                  {j.id} (lỗi {j.attempts} lần)
                </div>
                <div className="font-sans text-[var(--ink-secondary)]">{j.payload}</div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Live status */}
      <div className="rounded-xl p-3 bg-[var(--bg-code)] border border-[var(--border-subtle)] font-mono-ui text-xs text-[var(--ink-primary)]">
        {qState.lastEvent}
      </div>
    </div>
  );
}
