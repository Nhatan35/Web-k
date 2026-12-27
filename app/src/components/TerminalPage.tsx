import { FolderOpen, Terminal } from 'lucide-react';
import { InteractiveTerminal } from './InteractiveTerminal';

export function TerminalPage({
  persistedTags = [],
  onCompleteTag,
}: {
  persistedTags?: string[];
  onCompleteTag?: (tag: string) => void;
}) {
  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
      <div className="card-framed p-5 space-y-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          <Terminal className="w-4 h-4 text-emerald-500" />
          Phòng Lab Dòng Lệnh (Interactive Terminal)
        </div>
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
          Gõ & thực hành mọi câu lệnh mạng ngay trên trình duyệt
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Bạn chưa quen mở PowerShell hay sợ gõ nhầm làm hỏng máy? Hãy luyện tập thoải mái ở đây trước — Terminal này mô phỏng cả <strong>DNS Cache thật</strong>, <strong>cổng TCP 4000</strong> (chạy 2 lần sẽ thấy lỗi <code className="inline-token">EADDRINUSE</code>!) và <strong>Docker Redis</strong>.
        </p>
      </div>

      <InteractiveTerminal
        title="Phòng Lab Tự Do (Hỗ trợ 30+ lệnh từ Module 0 → 11: curl.exe, nslookup, node, docker, grpcurl, wscat...)"
        tall
        persistedTags={persistedTags}
        onCompleteTag={onCompleteTag}
      />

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
