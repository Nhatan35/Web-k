import { useState } from 'react';
import { CheckCircle2, SearchCheck, XCircle } from 'lucide-react';

export interface StatusCase {
  id: string;
  scenario: string;
  options: { code: number; label: string }[];
  correct: number;
  explanation: string;
}

export const STATUS_CASES: StatusCase[] = [
  {
    id: 'sc-1',
    scenario:
      'Mở bán vé concert lúc 20:00: Nginx nhận request bình thường nhưng server Node.js phía sau bị sập kết nối (không trả lời hợp lệ cho Nginx).',
    options: [
      { code: 404, label: '404 Not Found' },
      { code: 502, label: '502 Bad Gateway' },
      { code: 401, label: '401 Unauthorized' },
      { code: 304, label: '304 Not Modified' },
    ],
    correct: 502,
    explanation:
      '502 Bad Gateway nghĩa là cổng trung gian (Nginx/Load Balancer) vẫn sống, nhưng backend phía sau chết hoặc trả phản hồi hỏng.',
  },
  {
    id: 'sc-2',
    scenario:
      'Người dùng bấm nút "Gửi lại mã OTP" 15 lần liên tục trong 10 giây nên hệ thống chống spam chặn lại tạm thời.',
    options: [
      { code: 403, label: '403 Forbidden' },
      { code: 429, label: '429 Too Many Requests' },
      { code: 500, label: '500 Internal Server Error' },
      { code: 204, label: '204 No Content' },
    ],
    correct: 429,
    explanation:
      '429 Too Many Requests là mã chuẩn cho Rate Limiting, thường đi kèm header `Retry-After` báo cần chờ bao nhiêu giây.',
  },
  {
    id: 'sc-3',
    scenario:
      'Nhân viên bán hàng ĐÃ đăng nhập hợp lệ bằng tài khoản của mình, nhưng bấm vào trang "/admin/xoa-he-thong" chỉ dành cho Giám đốc.',
    options: [
      { code: 401, label: '401 Unauthorized' },
      { code: 403, label: '403 Forbidden' },
      { code: 404, label: '404 Not Found' },
      { code: 409, label: '409 Conflict' },
    ],
    correct: 403,
    explanation:
      '401 = chưa biết bạn là ai (chưa đăng nhập / token hết hạn). 403 = đã biết bạn là ai rồi nhưng bạn KHÔNG CÓ QUYỀN truy cập tài nguyên này.',
  },
  {
    id: 'sc-4',
    scenario:
      'Khách đăng ký tài khoản với email "an@gmail.com", nhưng email này đã tồn tại trong cơ sở dữ liệu.',
    options: [
      { code: 409, label: '409 Conflict' },
      { code: 504, label: '504 Gateway Timeout' },
      { code: 301, label: '301 Moved Permanently' },
      { code: 201, label: '201 Created' },
    ],
    correct: 409,
    explanation:
      '409 Conflict báo yêu cầu xung đột với trạng thái hiện tại của server (trùng email, trùng mã đơn, hết tồn kho).',
  },
  {
    id: 'sc-5',
    scenario:
      'Nginx chuyển request sang backend xử lý báo cáo nặng, nhưng chờ quá 60 giây backend vẫn chưa phản hồi kịp nên Nginx ngắt.',
    options: [
      { code: 502, label: '502 Bad Gateway' },
      { code: 503, label: '503 Service Unavailable' },
      { code: 504, label: '504 Gateway Timeout' },
      { code: 400, label: '400 Bad Request' },
    ],
    correct: 504,
    explanation:
      '504 Gateway Timeout: backend vẫn sống nhưng xử lý QUÁ LÂU vượt ngưỡng timeout của proxy/gateway.',
  },
  {
    id: 'sc-6',
    scenario:
      'Trình duyệt gửi kèm ETag của file logo.png; server kiểm tra thấy ảnh chưa đổi nên bảo trình duyệt cứ dùng bản cache cũ (body 0 byte).',
    options: [
      { code: 200, label: '200 OK' },
      { code: 206, label: '206 Partial Content' },
      { code: 304, label: '304 Not Modified' },
      { code: 302, label: '302 Found' },
    ],
    correct: 304,
    explanation:
      '304 Not Modified tiết kiệm toàn bộ băng thông tải file khi nội dung phía server không thay đổi so với cache của trình duyệt.',
  },
];

export function StatusDetectiveSim() {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  const cur = STATUS_CASES[idx];
  const isCorrect = picked === cur.correct;

  const handlePick = (code: number) => {
    if (picked !== null) return;
    setPicked(code);
    if (code === cur.correct) setScore((s) => s + 1);
  };

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
          <SearchCheck className="w-4 h-4 text-amber-500" />
          Mô phỏng: Thám tử Status Code ({idx + 1} / {STATUS_CASES.length})
        </div>
        <span className="font-mono-ui text-xs px-2.5 py-0.5 rounded-full bg-[var(--accent-mint-soft)] border border-[var(--accent-mint)]">
          Đúng: <strong>{score}</strong> / {STATUS_CASES.length}
        </span>
      </div>

      <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm sm:text-[15px] leading-relaxed text-[var(--ink-primary)] font-medium">
        {cur.scenario}
      </div>

      <div className="grid sm:grid-cols-2 gap-2.5">
        {cur.options.map((opt) => {
          const chosen = picked === opt.code;
          let cls = 'bg-[var(--bg-card)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]';
          if (picked !== null) {
            if (opt.code === cur.correct) cls = 'bg-[var(--accent-mint-soft)] border-emerald-600 font-bold';
            else if (chosen) cls = 'bg-[var(--accent-rose-soft)] border-rose-600';
          }
          return (
            <button
              key={opt.code}
              type="button"
              disabled={picked !== null}
              onClick={() => handlePick(opt.code)}
              className={`text-left px-3.5 py-2.5 rounded-lg border-[1.5px] font-mono-ui text-xs sm:text-sm transition cursor-pointer disabled:cursor-default ${cls}`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {picked !== null && (
        <div
          className={`rounded-xl p-3.5 border text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3 ${
            isCorrect
              ? 'bg-[var(--accent-mint-soft)] border-emerald-600'
              : 'bg-[var(--accent-rose-soft)] border-rose-600'
          }`}
        >
          <div className="flex items-start gap-2 flex-1">
            {isCorrect ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--text-success)] mt-0.5" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0 text-[var(--text-danger)] mt-0.5" />
            )}
            <span>{cur.explanation}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              if (idx + 1 < STATUS_CASES.length) {
                setIdx((i) => i + 1);
                setPicked(null);
              } else {
                setIdx(0);
                setPicked(null);
                setScore(0);
              }
            }}
            className="btn-framed px-3 py-1.5 text-xs bg-[var(--accent-mint)] shrink-0"
          >
            {idx + 1 < STATUS_CASES.length ? 'Tình huống tiếp →' : 'Chơi lại từ đầu'}
          </button>
        </div>
      )}
    </div>
  );
}
