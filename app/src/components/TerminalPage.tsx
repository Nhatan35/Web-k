import { useRef, useState } from 'react';
import { CheckCircle2, FolderOpen, Play, Sparkles, Terminal } from 'lucide-react';
import { InteractiveTerminal } from './InteractiveTerminal';

interface MissionPack {
  id: string;
  title: string;
  badge: string;
  steps: { label: string; cmd: string; tag: string }[];
}

const MISSION_PACKS: MissionPack[] = [
  {
    id: 'm-net',
    title: 'Nhiệm vụ 1: Bác sĩ Mạng (Module 0–1)',
    badge: 'Cơ bản',
    steps: [
      { label: 'Xem IP LAN & Gateway', cmd: 'ipconfig', tag: 'ipconfig' },
      { label: 'Lần từng Router ra Google', cmd: 'tracert google.com', tag: 'tracert' },
      { label: 'Tra DNS (MISS → HIT)', cmd: 'nslookup shopee.vn', tag: 'nslookup' },
      { label: 'Xóa DNS Cache Windows', cmd: 'ipconfig /flushdns', tag: 'ipconfig /flushdns' },
    ],
  },
  {
    id: 'm-http',
    title: 'Nhiệm vụ 2: Soi HTTP, TLS 1.3 & CORS (Module 2–3)',
    badge: 'HTTP/Web',
    steps: [
      { label: 'Đo DNS/TCP/TLS/TTFB', cmd: 'node measure.mjs vnexpress.net', tag: 'node measure.mjs' },
      { label: 'Soi chứng chỉ TLS Vietcombank', cmd: 'curl.exe -v https://vietcombank.com.vn', tag: 'curl.exe -v' },
      { label: 'Tải 100 byte (Range 206)', cmd: 'curl.exe -r 0-99 https://cdn.shop.vn/video.mp4', tag: 'curl.exe -r' },
      { label: 'Gửi Preflight OPTIONS CORS', cmd: 'curl.exe -X OPTIONS https://api.shop.vn/orders', tag: 'curl.exe -X OPTIONS' },
    ],
  },
  {
    id: 'm-api',
    title: 'Nhiệm vụ 3: Realtime, JWT & Rate Limit (Module 5–9)',
    badge: 'Backend',
    steps: [
      { label: 'Chạy SSE Streaming Server', cmd: 'node sse-server.mjs', tag: 'node sse-server.mjs' },
      { label: 'Ký & thử giả mạo JWT HS256', cmd: 'node jwt-demo.mjs', tag: 'node jwt-demo.mjs' },
      { label: 'Bắn 6 req xem lỗi 429', cmd: 'node rate-limit.mjs', tag: 'node rate-limit.mjs' },
      { label: 'Soi Set-Cookie HttpOnly', cmd: 'node session-server.mjs', tag: 'node session-server.mjs' },
    ],
  },
  {
    id: 'm-ops',
    title: 'Nhiệm vụ 4: Port 4000, Docker & Redis (Module 0, 1 & 7)',
    badge: 'Hạ tầng',
    steps: [
      { label: 'Bật TCP Server cổng 4000', cmd: 'node server.mjs', tag: 'node server.mjs' },
      { label: 'Gửi tin TCP Client', cmd: 'node client.mjs', tag: 'node client.mjs' },
      { label: 'Bật Container Redis :6379', cmd: 'docker run -p 6379:6379 redis', tag: 'docker run' },
      { label: 'Xem Container đang chạy', cmd: 'docker ps', tag: 'docker ps' },
    ],
  },
];

export function TerminalPage({
  persistedTags = [],
  onCompleteTag,
}: {
  persistedTags?: string[];
  onCompleteTag?: (tag: string) => void;
}) {
  const [extCmd, setExtCmd] = useState<{ cmd: string; seq: number } | null>(null);
  const termRef = useRef<HTMLDivElement | null>(null);

  const runMission = (cmd: string) => {
    setExtCmd((prev) => ({ cmd, seq: (prev?.seq ?? 0) + 1 }));
    termRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
      <div className="card-framed p-5 space-y-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          <Terminal className="w-4 h-4 text-emerald-500" />
          Phòng Lab Dòng Lệnh (Interactive Terminal)
        </div>
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
          Gõ &amp; thực hành mọi câu lệnh mạng ngay trên trình duyệt
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Bạn chưa quen mở PowerShell hay sợ gõ nhầm làm hỏng máy? Hãy luyện tập thoải mái ở đây trước — Terminal này mô phỏng cả <strong>DNS Cache thật</strong>, <strong>cổng TCP 4000</strong> (chạy 2 lần sẽ thấy lỗi <code className="inline-token">EADDRINUSE</code>!) và <strong>Docker Redis</strong>.
        </p>
      </div>

      {/* 4 Guided Mission Packs */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          <Sparkles className="w-4 h-4 text-amber-500" />
          4 Chuỗi nhiệm vụ thực chiến (Bấm để chạy thẳng vào Terminal bên dưới)
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {MISSION_PACKS.map((pack) => {
            const doneInPack = pack.steps.filter((s) => persistedTags.includes(s.tag)).length;
            return (
              <div key={pack.id} className="card-paper p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-bold text-[var(--ink-primary)]">
                    {pack.title}
                  </span>
                  <span className="font-mono-ui text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-blue-soft)] border border-[var(--accent-blue)] shrink-0">
                    {doneInPack}/{pack.steps.length}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {pack.steps.map((s) => {
                    const done = persistedTags.includes(s.tag);
                    return (
                      <button
                        key={s.cmd}
                        type="button"
                        onClick={() => runMission(s.cmd)}
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--accent-mint-soft)] border border-[var(--border-subtle)] text-left text-xs transition cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          {done ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[var(--text-success)]" />
                          ) : (
                            <Play className="w-3 h-3 shrink-0 text-[var(--text-link)]" />
                          )}
                          <span className="truncate font-medium text-[var(--ink-primary)]">
                            {s.label}
                          </span>
                        </span>
                        <code className="font-mono-ui text-[10px] text-[var(--ink-muted)] shrink-0 hidden sm:inline">
                          {s.cmd.length > 26 ? `${s.cmd.slice(0, 25)}…` : s.cmd}
                        </code>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div ref={termRef}>
        <InteractiveTerminal
          title="Phòng Lab Tự Do (Hỗ trợ 30+ lệnh từ Module 0 → 11: curl.exe, nslookup, node, docker, grpcurl, wscat...)"
          tall
          persistedTags={persistedTags}
          onCompleteTag={onCompleteTag}
          externalCommand={extCmd}
        />
      </div>

      <div className="card-paper p-5 space-y-3">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          <FolderOpen className="w-4 h-4" />
          Khi đã quen tay — chuyển sang chạy trên Windows thật!
        </div>
        <div className="grid sm:grid-cols-3 gap-3 text-xs sm:text-sm text-[var(--ink-secondary)]">
          <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <div className="font-mono-ui font-bold text-[var(--ink-primary)] mb-1">
              Bước 1 · Mở Terminal thật
            </div>
            Bấm đúp file <code className="inline-token">mo-terminal-lab.bat</code> trong{' '}
            <code className="inline-token">C:\Projects\web-communication-course\</code> (hoặc bấm phím Windows → gõ{' '}
            <code className="inline-token">PowerShell</code>).
          </div>
          <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <div className="font-mono-ui font-bold text-[var(--ink-primary)] mb-1">
              Bước 2 · Chạy lệnh đo mạng thật
            </div>
            Thử gõ <code className="inline-token">ipconfig</code>,{' '}
            <code className="inline-token">tracert -d google.com</code>,{' '}
            <code className="inline-token">nslookup shopee.vn</code> để xem IP và số ms thật của Wi-Fi nhà bạn.
          </div>
          <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <div className="font-mono-ui font-bold text-[var(--ink-primary)] mb-1">
              Bước 3 · Tự viết code trong labs/
            </div>
            Mở các bài trong <code className="inline-token">labs/*/start/</code> bằng VS Code, tự điền phần <code className="inline-token">TODO</code> rồi đối chiếu với <code className="inline-token">solution/</code>.
          </div>
        </div>
      </div>
    </div>
  );
}
