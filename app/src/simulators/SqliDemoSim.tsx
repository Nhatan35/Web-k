import { useState } from 'react';
import { Database, ShieldAlert, ShieldCheck } from 'lucide-react';

export function buildUnsafeQuery(email: string, password: string): string {
  return `SELECT id, email, role FROM users WHERE email = '${email}' AND password = '${password}';`;
}

export function isInjectionAttempt(input: string): boolean {
  return /('|")\s*(or|and)\s+.*=|(--|;|\/\*)/i.test(input);
}

const FAKE_USERS = [
  { id: 1, email: 'admin@bank.vn', password: 'SuperSecret#2026', role: 'ADMIN' },
  { id: 2, email: 'an@gmail.com', password: '123456', role: 'USER' },
];

export function SqliDemoSim() {
  const [email, setEmail] = useState("admin@bank.vn' --");
  const [password, setPassword] = useState('sai-mat-khau');
  const [useParameterized, setUseParameterized] = useState(false);

  const unsafeSql = buildUnsafeQuery(email, password);
  const isAttack = isInjectionAttempt(email) || isInjectionAttempt(password);

  // Evaluate against fake in-memory table
  const exactMatch = FAKE_USERS.find((u) => u.email === email && u.password === password);
  const bypassed = !useParameterized && isAttack;
  const loggedInUser = bypassed ? FAKE_USERS[0] : exactMatch ?? null;

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] flex items-center gap-2">
          <Database className="w-4 h-4 text-[var(--text-link)]" />
          Mô phỏng: SQL Injection — Cộng chuỗi vs Parameterized Query
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => {
              setEmail("admin@bank.vn' --");
              setPassword('bat-ky');
            }}
            className="px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono-ui text-[11px] text-[var(--ink-primary)] cursor-pointer"
          >
            Payload 1: &apos; --
          </button>
          <button
            type="button"
            onClick={() => {
              setEmail("' OR '1'='1' --");
              setPassword('x');
            }}
            className="px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono-ui text-[11px] text-[var(--ink-primary)] cursor-pointer"
          >
            Payload 2: OR 1=1
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 text-xs">
        <div className="space-y-2 p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
          <div>
            <label className="block font-mono-ui text-[11px] text-[var(--ink-muted)] mb-1">
              Email nhập vào:
            </label>
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label="Email thử nghiệm SQL Injection"
              className="w-full px-2.5 py-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono-ui text-xs text-[var(--ink-primary)]"
            />
          </div>
          <div>
            <label className="block font-mono-ui text-[11px] text-[var(--ink-muted)] mb-1">
              Mật khẩu nhập vào:
            </label>
            <input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-label="Mật khẩu thử nghiệm SQL Injection"
              className="w-full px-2.5 py-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono-ui text-xs text-[var(--ink-primary)]"
            />
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col justify-between gap-2">
          <div className="font-mono-ui text-[11px] font-bold text-[var(--ink-primary)]">
            Chọn cách viết truy vấn ở Backend:
          </div>
          <div className="flex flex-col gap-1.5 font-mono-ui text-xs">
            <button
              type="button"
              onClick={() => setUseParameterized(false)}
              className={`px-3 py-2 rounded-lg border text-left cursor-pointer ${
                !useParameterized
                  ? 'bg-[var(--accent-rose)] border-[var(--border-strong)] font-bold text-[var(--ink-primary)]'
                  : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
              }`}
            >
              ✕ Cộng chuỗi trực tiếp (String Concat)
            </button>
            <button
              type="button"
              onClick={() => setUseParameterized(true)}
              className={`px-3 py-2 rounded-lg border text-left cursor-pointer ${
                useParameterized
                  ? 'bg-[var(--accent-mint)] border-[var(--border-strong)] font-bold text-[var(--ink-primary)]'
                  : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
              }`}
            >
              ✓ Parameterized Query ($1, $2)
            </button>
          </div>
        </div>
      </div>

      {/* SQL Sent to DB */}
      <div className="rounded-xl p-3 bg-[var(--bg-code)] border border-[var(--border-subtle)] font-mono-ui text-xs space-y-1">
        <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
          Câu lệnh SQL Database nhận được
        </div>
        {useParameterized ? (
          <div className="space-y-1">
            <pre className="m-0 whitespace-pre-wrap break-all text-[var(--text-success)]">
              SQL: SELECT id, email, role FROM users WHERE email = $1 AND password = $2;
            </pre>
            <pre className="m-0 whitespace-pre-wrap break-all text-[var(--ink-secondary)]">
              Params: [{JSON.stringify(email)}, {JSON.stringify(password)}]
            </pre>
          </div>
        ) : (
          <pre className="m-0 whitespace-pre-wrap break-all text-[var(--text-danger)]">
            {unsafeSql}
          </pre>
        )}
      </div>

      {/* Outcome */}
      <div
        className={`rounded-xl p-3.5 border text-xs sm:text-sm flex items-start gap-2.5 ${
          bypassed
            ? 'bg-[var(--accent-rose-soft)] border-rose-600'
            : 'bg-[var(--accent-mint-soft)] border-emerald-600'
        }`}
      >
        {bypassed ? (
          <ShieldAlert className="w-5 h-5 shrink-0 text-[var(--text-danger)] mt-0.5" />
        ) : (
          <ShieldCheck className="w-5 h-5 shrink-0 text-[var(--text-success)] mt-0.5" />
        )}
        <div>
          {bypassed ? (
            <>
              <div className="font-mono-ui text-xs font-bold text-[var(--text-danger)]">
                ⚠ XÂM NHẬP THÀNH CÔNG KHÔNG CẦN MẬT KHẨU!
              </div>
              <div className="text-[var(--ink-primary)] mt-0.5">
                Dấu <code>--</code> đã biến đoạn kiểm tra mật khẩu thành ghi chú! Hacker đăng nhập thẳng vào tài khoản <strong>{loggedInUser?.email} ({loggedInUser?.role})</strong>.
              </div>
            </>
          ) : loggedInUser ? (
            <div className="text-[var(--ink-primary)]">
              ✓ Đăng nhập hợp lệ đúng email & mật khẩu: <strong>{loggedInUser.email}</strong>.
            </div>
          ) : (
            <>
              <div className="font-mono-ui text-xs font-bold text-[var(--text-success)]">
                ✓ CHẶN THÀNH CÔNG (401 Sai tài khoản/mật khẩu)
              </div>
              <div className="text-[var(--ink-primary)] mt-0.5">
                Database tìm người dùng có đúng chuỗi email theo nghĩa đen là <code>{email}</code> — không có ai khớp nên tấn công hoàn toàn vô hiệu!
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
