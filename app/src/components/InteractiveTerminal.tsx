import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Monitor,
  Play,
  RotateCcw,
  Terminal as TerminalIcon,
  Trash2,
} from 'lucide-react';
import {
  createInitialTerminalState,
  executeTerminalCommand,
  type TerminalState,
} from '../terminal/commandEngine';

export interface SuggestedCommand {
  cmd: string;
  tag: string;
  desc: string;
}

export const LESSON_COMMANDS: Record<string, SuggestedCommand[]> = {
  'm0-01-setup': [
    { cmd: 'node -v; npm -v', tag: 'node -v', desc: 'Kiểm tra Node.js và npm' },
    { cmd: 'where.exe node', tag: 'where.exe node', desc: 'Tìm vị trí node.exe trong PATH' },
    { cmd: 'curl.exe --version', tag: 'curl.exe --version', desc: 'Kiểm tra curl.exe thật' },
    { cmd: 'curl --version', tag: '', desc: 'Thử bẫy alias curl' },
  ],
  'm0-02-devtools-network': [
    { cmd: 'node measure.mjs vnexpress.net', tag: 'node measure.mjs', desc: 'Đo DNS, TCP, TLS, TTFB' },
    { cmd: 'curl.exe -I https://vnexpress.net', tag: 'curl.exe -I', desc: 'Xem Response Headers' },
  ],
  'm0-03-js-node': [
    { cmd: 'node fetch-demo.mjs', tag: 'node fetch-demo.mjs', desc: 'Gọi API bằng fetch()' },
    { cmd: 'node verify.mjs', tag: 'node verify.mjs', desc: 'Chạy kiểm thử Lab 0.3' },
    { cmd: 'node -v', tag: 'node -v', desc: 'Kiểm tra Node' },
  ],
  'm0-04-git-docker': [
    { cmd: 'git --version', tag: 'git --version', desc: 'Kiểm tra Git' },
    { cmd: 'docker run -p 6379:6379 redis', tag: 'docker run', desc: 'Bật container Redis #1' },
    { cmd: 'docker ps', tag: 'docker ps', desc: 'Xem container đang chạy' },
    { cmd: 'docker run -p 6380:6379 redis', tag: 'docker run', desc: 'Bật container Redis #2 khác cổng Host' },
  ],
  'm1-01-internet-packets': [
    { cmd: 'ping 192.168.1.1', tag: 'ping', desc: 'Ping Router nhà' },
    { cmd: 'ping 8.8.8.8', tag: 'ping', desc: 'Ping ra Internet' },
    { cmd: 'tracert google.com', tag: 'tracert', desc: 'Lần từng Router (hop)' },
  ],
  'm1-02-ip-subnet-nat': [
    { cmd: 'ipconfig', tag: 'ipconfig', desc: 'Xem IP Private (LAN)' },
    { cmd: 'curl.exe https://ifconfig.me', tag: 'curl.exe ifconfig.me', desc: 'Xem IP Public ngoài Internet' },
    { cmd: 'ping 127.0.0.1', tag: 'ping', desc: 'Ping localhost (<1ms)' },
  ],
  'm1-03-port-socket': [
    { cmd: 'netstat -ano', tag: 'netstat', desc: 'Xem kết nối & cổng đang mở' },
    { cmd: 'node server.mjs', tag: 'node server.mjs', desc: 'Mở TCP Server cổng 4000' },
    { cmd: 'node client.mjs', tag: 'node client.mjs', desc: 'Gửi tin tới cổng 4000' },
  ],
  'm1-04-tcp-udp': [
    { cmd: 'node udp-client.mjs', tag: 'node udp-client.mjs', desc: 'Gửi UDP khi server chưa bật' },
    { cmd: 'node udp-server.mjs', tag: 'node udp-server.mjs', desc: 'Bật UDP Server cổng 41234' },
    { cmd: 'netstat -ano', tag: 'netstat', desc: 'Kiểm tra cổng đang lắng nghe' },
  ],
  'm1-05-dns': [
    { cmd: 'nslookup shopee.vn', tag: 'nslookup', desc: 'Tra bản ghi A (lần 1 MISS, lần 2 HIT)' },
    { cmd: 'nslookup -type=MX gmail.com', tag: 'nslookup', desc: 'Tra máy chủ nhận email' },
    { cmd: 'ipconfig /displaydns', tag: 'ipconfig /displaydns', desc: 'Xem DNS Cache Windows' },
    { cmd: 'ipconfig /flushdns', tag: 'ipconfig /flushdns', desc: 'Xóa sạch DNS Cache' },
  ],
  'm1-06-request-journey': [
    { cmd: 'node measure.mjs vnexpress.net', tag: 'node measure.mjs', desc: 'Đo web đặt tại Việt Nam' },
    { cmd: 'node measure.mjs example.com', tag: 'node measure.mjs', desc: 'Đo web đặt tại Mỹ' },
    { cmd: 'curl.exe -I https://shopee.vn', tag: 'curl.exe -I', desc: 'Soi HTTP Headers' },
  ],
  'm2-01-http-anatomy': [
    { cmd: 'node raw-http.mjs', tag: 'node raw-http.mjs', desc: 'Chạy HTTP Server thuần Node.js' },
    { cmd: 'curl.exe -I https://shopee.vn', tag: 'curl.exe -I', desc: 'Xem Status line & Headers' },
  ],
  'm2-02-methods': [
    { cmd: 'curl.exe -X POST https://jsonplaceholder.typicode.com/posts', tag: 'curl.exe -X', desc: 'Gửi POST tạo tài nguyên (201)' },
    { cmd: 'curl.exe -X DELETE https://jsonplaceholder.typicode.com/posts/1', tag: 'curl.exe -X', desc: 'Gửi DELETE xóa (204)' },
  ],
  'm2-03-status-codes': [
    { cmd: 'curl.exe -I https://shopee.vn', tag: 'curl.exe -I', desc: 'Xem mã 200 OK' },
    { cmd: 'curl.exe -X POST https://api.shop.vn/orders', tag: 'curl.exe -X', desc: 'Xem mã 201 Created' },
  ],
  'm2-04-headers': [
    { cmd: 'curl.exe -H "Accept: application/json" https://api.shop.vn/products', tag: 'curl.exe -H', desc: 'Xin định dạng JSON' },
    { cmd: 'curl.exe -H "Accept: text/html" https://api.shop.vn/products', tag: 'curl.exe -H', desc: 'Xin định dạng HTML' },
  ],
  'm2-05-cookies-session': [
    { cmd: 'node session-server.mjs', tag: 'node session-server.mjs', desc: 'Xem header Set-Cookie bảo mật' },
    { cmd: 'curl.exe -I https://shopee.vn', tag: 'curl.exe -I', desc: 'Kiểm tra headers phản hồi' },
  ],
  'm2-06-https-tls': [
    { cmd: 'curl.exe -v https://vietcombank.com.vn', tag: 'curl.exe -v', desc: 'Xem bắt tay TLS 1.3 & chứng chỉ CA' },
    { cmd: 'curl.exe -I https://shopee.vn', tag: 'curl.exe -I', desc: 'Tìm header Strict-Transport-Security (HSTS)' },
  ],
  'm2-07-http-versions': [
    { cmd: 'curl.exe -v https://google.com', tag: 'curl.exe -v', desc: 'Kiểm tra HTTP/2 multiplexing' },
    { cmd: 'node measure.mjs vnexpress.net', tag: 'node measure.mjs', desc: 'Đo RTT & TLS' },
  ],
  'm2-08-url-encoding': [
    { cmd: 'node url-parse.mjs', tag: 'node url-parse.mjs', desc: 'Tách URL & giải mã tiếng Việt %C3%A1o' },
  ],
  'm2-09-range-requests': [
    { cmd: 'curl.exe -r 0-99 https://cdn.shop.vn/video.mp4', tag: 'curl.exe -r', desc: 'Tải 100 bytes đầu (206 Partial Content)' },
  ],
  'm3-03-cors': [
    { cmd: 'curl.exe -X OPTIONS https://api.shop.vn/orders', tag: 'curl.exe -X OPTIONS', desc: 'Gửi Preflight OPTIONS kiểm tra CORS' },
    { cmd: 'node cors-server.mjs', tag: 'node cors-server.mjs', desc: 'Chạy CORS Server cấu hình chuẩn' },
  ],
  'm3-04-browser-cache': [
    { cmd: 'curl.exe -I https://shopee.vn', tag: 'curl.exe -I', desc: 'Soi header Cache-Control & ETag' },
  ],
  'm5-02-sse': [
    { cmd: 'node sse-server.mjs', tag: 'node sse-server.mjs', desc: 'Chạy Server-Sent Events streaming chữ' },
  ],
  'm6-02-jwt': [
    { cmd: 'node jwt-demo.mjs', tag: 'node jwt-demo.mjs', desc: 'Ký & xác minh chữ ký JWT HS256' },
  ],
  'm9-03-rate-limit': [
    { cmd: 'node rate-limit.mjs', tag: 'node rate-limit.mjs', desc: 'Bắn 6 request xem mã 429 Too Many Requests' },
  ],
};

function getFallbackCommands(lessonSlug?: string): SuggestedCommand[] {
  if (lessonSlug?.startsWith('m3-')) {
    return [
      { cmd: 'curl.exe -X OPTIONS https://api.shop.vn/orders', tag: 'curl.exe -X OPTIONS', desc: 'Kiểm tra Preflight CORS' },
      { cmd: 'curl.exe -I https://shopee.vn', tag: 'curl.exe -I', desc: 'Soi Cache-Control & Security Headers' },
      { cmd: 'node cors-server.mjs', tag: 'node cors-server.mjs', desc: 'Demo CORS Server chuẩn' },
    ];
  }
  if (lessonSlug?.startsWith('m4-')) {
    return [
      { cmd: 'curl.exe -H "Accept: application/json" https://api.shop.vn/products', tag: 'curl.exe -H', desc: 'Gọi REST API JSON' },
      { cmd: 'curl.exe -X POST https://api.shop.vn/orders', tag: 'curl.exe -X', desc: 'Tạo tài nguyên mới (201)' },
      { cmd: 'curl.exe -X DELETE https://api.shop.vn/orders/1', tag: 'curl.exe -X', desc: 'Xóa tài nguyên (204)' },
    ];
  }
  if (lessonSlug?.startsWith('m5-')) {
    return [
      { cmd: 'node sse-server.mjs', tag: 'node sse-server.mjs', desc: 'Chạy luồng SSE 1 chiều' },
      { cmd: 'netstat -ano', tag: 'netstat', desc: 'Xem các kết nối TCP đang giữ mở' },
    ];
  }
  if (lessonSlug?.startsWith('m6-')) {
    return [
      { cmd: 'node jwt-demo.mjs', tag: 'node jwt-demo.mjs', desc: 'Kiểm chứng chữ ký JWT HS256' },
      { cmd: 'node session-server.mjs', tag: 'node session-server.mjs', desc: 'Xem Set-Cookie HttpOnly/SameSite' },
    ];
  }
  if (lessonSlug?.startsWith('m7-') || lessonSlug?.startsWith('m8-')) {
    return [
      { cmd: 'docker run -p 6379:6379 redis', tag: 'docker run', desc: 'Bật Redis Cache container' },
      { cmd: 'docker ps', tag: 'docker ps', desc: 'Kiểm tra container đang chạy' },
      { cmd: 'nslookup -type=TXT google.com', tag: 'nslookup', desc: 'Soi bản ghi SPF/TXT Email' },
    ];
  }
  if (lessonSlug?.startsWith('m9-') || lessonSlug?.startsWith('m10-') || lessonSlug?.startsWith('m11-')) {
    return [
      { cmd: 'node rate-limit.mjs', tag: 'node rate-limit.mjs', desc: 'Thử nghiệm Token Bucket 429' },
      { cmd: 'node measure.mjs vnexpress.net', tag: 'node measure.mjs', desc: 'Đo DNS/TCP/TLS/TTFB thực tế' },
      { cmd: 'curl.exe -I https://shopee.vn', tag: 'curl.exe -I', desc: 'Kiểm tra HSTS & Security Headers' },
    ];
  }
  return [
    { cmd: 'ipconfig', tag: 'ipconfig', desc: 'Xem IP LAN' },
    { cmd: 'ping 8.8.8.8', tag: 'ping', desc: 'Đo RTT' },
    { cmd: 'tracert google.com', tag: 'tracert', desc: 'Lần từng Router' },
    { cmd: 'nslookup shopee.vn', tag: 'nslookup', desc: 'Tra cứu DNS' },
    { cmd: 'netstat -ano', tag: 'netstat', desc: 'Xem cổng TCP' },
    { cmd: 'node measure.mjs vnexpress.net', tag: 'node measure.mjs', desc: 'Đo DNS/TCP/TLS/TTFB' },
  ];
}

interface HistoryLine {
  id: number;
  command: string;
  output: string;
  isError?: boolean;
  hint?: string;
}

interface InteractiveTerminalProps {
  lessonSlug?: string;
  title?: string;
  tall?: boolean;
  persistedTags?: string[];
  onCompleteTag?: (tag: string) => void;
  externalCommand?: { cmd: string; expectedOutput?: string; seq: number } | null;
}

export function InteractiveTerminal({
  lessonSlug,
  title = 'Terminal thực hành trực tiếp (Gõ lệnh ngay tại đây — không cần cài gì)',
  tall = false,
  persistedTags = [],
  onCompleteTag,
  externalCommand = null,
}: InteractiveTerminalProps) {
  const [termState, setTermState] = useState<TerminalState>(() => ({
    ...createInitialTerminalState(),
    completedCommands: persistedTags,
  }));
  const [lines, setLines] = useState<HistoryLine[]>([
    {
      id: 0,
      command: '',
      output:
        'Windows PowerShell Lab — Khóa học "Web Giao Tiếp Như Thế Nào"\n⚠ Đây là terminal MÔ PHỎNG: kết quả được dựng sẵn để bạn làm quen lệnh, không chạy mạng/code thật. Muốn chạy thật, mở PowerShell trên máy (nút "Cách mở trên Windows thật") và chạy lab trong thư mục labs/.\nGõ câu lệnh bên dưới rồi nhấn Enter (hoặc bấm nút gợi ý). Gõ `help` để xem tất cả lệnh.',
    },
  ]);
  const [input, setInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [histCursor, setHistCursor] = useState<number>(-1);
  const [showWindowsGuide, setShowWindowsGuide] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const suggested =
    (lessonSlug && LESSON_COMMANDS[lessonSlug]) || getFallbackCommands(lessonSlug);

  useEffect(() => {
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    });
  }, [lines]);

  const runCommand = (raw: string, expectedOutput?: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    setCmdHistory((prev) => [trimmed, ...prev.slice(0, 39)]);
    setHistCursor(-1);

    if (trimmed.toLowerCase() === 'clear' || trimmed.toLowerCase() === 'cls') {
      setLines([]);
      setInput('');
      return;
    }

    const res = executeTerminalCommand(trimmed, termState, expectedOutput);
    setTermState(res.nextState);
    if (res.matchedTag && onCompleteTag) {
      onCompleteTag(res.matchedTag);
    }
    setLines((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        command: trimmed,
        output: res.output,
        isError: res.isError,
        hint: res.hint,
      },
    ]);
    setInput('');
  };

  useEffect(() => {
    if (externalCommand && externalCommand.cmd) {
      runCommand(externalCommand.cmd, externalCommand.expectedOutput);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalCommand?.seq]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runCommand(input);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next = Math.min(cmdHistory.length - 1, histCursor + 1);
      if (next >= 0 && cmdHistory[next] !== undefined) {
        setHistCursor(next);
        setInput(cmdHistory[next]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = histCursor - 1;
      if (next < 0) {
        setHistCursor(-1);
        setInput('');
      } else if (cmdHistory[next] !== undefined) {
        setHistCursor(next);
        setInput(cmdHistory[next]);
      }
    }
  };

  const requiredTasks = suggested.filter((s) => s.tag);

  return (
    <div className="card-framed overflow-hidden">
      {/* Header bar */}
      <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
          <TerminalIcon className="w-4 h-4 text-emerald-500" />
          {title}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowWindowsGuide((v) => !v)}
            className="btn-framed px-2.5 py-1 text-[11px] bg-[var(--bg-card)] inline-flex items-center gap-1"
          >
            <Monitor className="w-3 h-3" />
            {showWindowsGuide ? 'Ẩn hướng dẫn Windows' : 'Cách mở trên Windows thật'}
          </button>
          <button
            type="button"
            onClick={() => setLines([])}
            className="btn-framed p-1.5 text-xs bg-[var(--bg-card)]"
            title="Xóa màn hình (clear)"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setTermState(createInitialTerminalState());
              setLines([
                {
                  id: Date.now(),
                  command: '',
                  output: 'Đã đặt lại trạng thái Terminal Lab (DNS Cache trống, đóng các cổng lab).',
                },
              ]);
            }}
            className="btn-framed p-1.5 text-xs bg-[var(--bg-card)]"
            title="Đặt lại toàn bộ trạng thái lab"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Optional real Windows PowerShell 3-step guide */}
      {showWindowsGuide && (
        <div className="px-4 py-3 bg-[var(--accent-blue-soft)] border-b border-[var(--border-subtle)] text-xs sm:text-sm space-y-1.5 text-[var(--ink-primary)]">
          <div className="font-mono-ui font-bold text-xs">
            Mở PowerShell thật trên máy Windows của bạn trong 3 giây:
          </div>
          <ol className="list-decimal pl-5 space-y-1 text-xs sm:text-[13px] text-[var(--ink-secondary)]">
            <li>
              <strong>Cách nhanh nhất (1 cú bấm đúp):</strong> Mở thư mục{' '}
              <code className="inline-token">C:\Projects\web-communication-course\</code> và bấm đúp file{' '}
              <code className="inline-token">mo-terminal-lab.bat</code> — cửa sổ PowerShell sẽ tự mở sẵn tại thư mục bài tập!
            </li>
            <li>
              <strong>Hoặc mở thủ công:</strong> Bấm phím <strong>Windows</strong> trên bàn phím → gõ{' '}
              <code className="inline-token">PowerShell</code> → bấm <strong>Enter</strong>.
            </li>
            <li>
              Dán lệnh bằng <strong>Chuột phải</strong> (hoặc <code className="inline-token">Ctrl + V</code>) rồi bấm <strong>Enter</strong> để chạy thật trên mạng nhà bạn.
            </li>
          </ol>
        </div>
      )}

      {/* Quick-Run Suggested Commands & Auto-Checklist */}
      <div className="px-4 py-2.5 bg-[var(--bg-card)] border-b border-[var(--border-subtle)] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-ui text-[var(--ink-muted)]">
          <span>Bấm nút dưới để chạy thử ngay (hoặc tự gõ tay ở ô dưới cùng):</span>
          {requiredTasks.length > 0 && (
            <span>
              Hoàn thành:{' '}
              <strong className="text-[var(--text-success)]">
                {
                  Array.from(new Set(requiredTasks.map((t) => t.tag))).filter((tag) =>
                    termState.completedCommands.includes(tag)
                  ).length
                }
                /{Array.from(new Set(requiredTasks.map((t) => t.tag))).length}
              </strong>
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {suggested.map((item, idx) => {
            const done = item.tag !== '' && termState.completedCommands.includes(item.tag);
            return (
              <button
                key={`${item.cmd}-${idx}`}
                type="button"
                onClick={() => {
                  runCommand(item.cmd);
                  inputRef.current?.focus();
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono-ui border transition cursor-pointer ${
                  done
                    ? 'bg-[var(--accent-mint-soft)] border-emerald-600 text-[var(--ink-primary)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--ink-primary)]'
                }`}
                title={item.desc}
              >
                {done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--text-success)] shrink-0" />
                ) : (
                  <Circle className="w-3 h-3 text-[var(--ink-muted)] shrink-0" />
                )}
                <span>{item.cmd}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Authentic Dark PowerShell Output Console */}
      <div
        ref={scrollRef}
        onClick={() => inputRef.current?.focus()}
        className={`bg-[#0d1117] text-[#e6edf3] font-mono-ui text-xs sm:text-[13px] p-4 overflow-y-auto space-y-3 cursor-text ${
          tall ? 'h-[420px]' : 'h-[280px]'
        }`}
      >
        {lines.map((line) => (
          <div key={line.id} className="space-y-1">
            {line.command && (
              <div className="flex items-center gap-2">
                <span className="text-emerald-400 font-bold shrink-0">PS C:\labs&gt;</span>
                <span className="text-sky-300 font-semibold">{line.command}</span>
              </div>
            )}
            {line.output && (
              <pre
                className={`whitespace-pre-wrap leading-relaxed m-0 pl-1 ${
                  line.isError ? 'text-rose-400' : 'text-[#c9d1d9]'
                }`}
              >
                {line.output}
              </pre>
            )}
            {line.hint && (
              <div className="mt-1 px-2.5 py-1.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs">
                💡 {line.hint}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Command Input Bar */}
      <div className="bg-[#161b22] border-t border-[#30363d] px-4 py-2.5 flex items-center gap-2 font-mono-ui text-xs sm:text-[13px]">
        <span className="text-emerald-400 font-bold shrink-0">PS C:\labs&gt;</span>
        <input
          ref={inputRef}
          aria-label="Ô nhập lệnh terminal mô phỏng"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Gõ lệnh tại đây (ví dụ: ipconfig, ping 8.8.8.8, nslookup shopee.vn)..."
          className="flex-1 bg-transparent text-[#f0f6fc] placeholder-[#6e7681] focus:outline-none"
          spellCheck={false}
          autoComplete="off"
        />
        <button
          type="button"
          onClick={() => runCommand(input)}
          className="px-3 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Play className="w-3 h-3" />
          Chạy
        </button>
      </div>
    </div>
  );
}
