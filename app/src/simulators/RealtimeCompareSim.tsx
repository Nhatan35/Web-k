import { useState } from 'react';
import { Radio } from 'lucide-react';

export function RealtimeCompareSim() {
  const [minutes, setMinutes] = useState(5);
  const [messagesCount, setMessagesCount] = useState(6);

  const pollIntervalSec = 2;
  const pollRequests = Math.floor((minutes * 60) / pollIntervalSec);
  const pollWasted = Math.max(0, pollRequests - messagesCount);
  const sseRequests = 1;
  const wsRequests = 1;

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
        <Radio className="w-4 h-4 text-sky-500" />
        Mô phỏng so sánh: Polling (2s/lần) vs SSE vs WebSocket
      </div>

      <div className="grid sm:grid-cols-2 gap-4 text-xs font-mono-ui">
        <div>
          <label className="block text-[var(--ink-secondary)] mb-1">
            Thời gian mở trang: <strong>{minutes} phút</strong>
          </label>
          <input
            type="range"
            min={1}
            max={30}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            className="w-full accent-sky-500"
          />
        </div>
        <div>
          <label className="block text-[var(--ink-secondary)] mb-1">
            Số sự kiện thật phát sinh: <strong>{messagesCount} tin nhắn / cập nhật</strong>
          </label>
          <input
            type="range"
            min={1}
            max={30}
            value={messagesCount}
            onChange={(e) => setMessagesCount(Number(e.target.value))}
            className="w-full accent-emerald-500"
          />
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-3 text-xs font-mono-ui">
        <div className="p-3.5 rounded-xl bg-[var(--accent-rose-soft)] border border-[var(--accent-rose)] space-y-1.5">
          <div className="font-bold text-[var(--ink-primary)]">Short Polling (2s/lần)</div>
          <div className="text-lg font-bold text-[var(--text-danger)]">{pollRequests} HTTP reqs</div>
          <div className="text-[var(--ink-secondary)] font-sans">
            Lãng phí <strong>{pollWasted}</strong> request rỗng ({Math.round((pollWasted / Math.max(1, pollRequests)) * 100)}%)! Độ trễ trung bình ~1s.
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--accent-blue-soft)] border border-[var(--accent-blue)] space-y-1.5">
          <div className="font-bold text-[var(--ink-primary)]">SSE (1 chiều Server → Client)</div>
          <div className="text-lg font-bold text-[var(--ink-primary)]">{sseRequests} kết nối HTTP</div>
          <div className="text-[var(--ink-secondary)] font-sans">
            Đẩy tức thì {messagesCount} sự kiện qua <code>text/event-stream</code>, tự nối lại kèm <code>Last-Event-ID</code>.
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--accent-mint-soft)] border border-[var(--accent-mint)] space-y-1.5">
          <div className="font-bold text-[var(--ink-primary)]">WebSocket (2 chiều Full-Duplex)</div>
          <div className="text-lg font-bold text-[var(--text-success)]">{wsRequests} kết nối TCP</div>
          <div className="text-[var(--ink-secondary)] font-sans">
            Gửi/nhận 2 chiều tức thì (frame nhị phân chỉ 2 byte header) — lý tưởng cho Chat & Game.
          </div>
        </div>
      </div>
    </div>
  );
}
