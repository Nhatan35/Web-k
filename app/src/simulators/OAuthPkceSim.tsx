import { useState } from 'react';
import { KeyRound, RotateCcw, ShieldAlert, ShieldCheck, Skull } from 'lucide-react';

/** Deterministic toy hash (NOT cryptographic) standing in for SHA-256. */
export function toyHash(input: string): string {
  let h = 5381;
  for (let i = 0; i < input.length; i++) {
    h = ((h << 5) + h + input.charCodeAt(i)) >>> 0;
  }
  return 'ch_' + h.toString(16).padStart(8, '0');
}

export function makeChallenge(verifier: string): string {
  return toyHash(verifier);
}

/** Authorization server check: hash(verifier) must equal the stored challenge. */
export function verifyPkce(verifier: string, challenge: string): boolean {
  if (!verifier || !challenge) return false;
  return makeChallenge(verifier) === challenge;
}

const VERIFIER = 'k3Jx9-secret-random-verifier';

const STEPS = [
  { title: '1. Client tạo code_verifier + code_challenge', detail: `code_verifier = "${VERIFIER}" (giữ bí mật trong app)\ncode_challenge = hash(verifier) = ${makeChallenge(VERIFIER)}` },
  { title: '2. Redirect sang /authorize kèm code_challenge', detail: `GET /authorize?response_type=code&client_id=app\n  &code_challenge=${makeChallenge(VERIFIER)}&code_challenge_method=S256` },
  { title: '3. User đăng nhập & đồng ý', detail: 'Authorization Server lưu code_challenge gắn với authorization code sắp phát.' },
  { title: '4. Server redirect về app kèm ?code=AUTH123', detail: '302 → https://app/callback?code=AUTH123\n(URL này có thể bị lộ qua log, history, app độc hại…)' },
  { title: '5. Đổi code lấy token tại /token', detail: 'POST /token  code=AUTH123 & code_verifier=…\nServer tính hash(verifier) và so với code_challenge đã lưu.' },
];

export function OAuthPkceSim() {
  const [step, setStep] = useState(0);
  const [attacker, setAttacker] = useState(false);

  const done = step >= STEPS.length - 1;
  const submitted = attacker ? '' : VERIFIER;
  const ok = verifyPkce(submitted, makeChallenge(VERIFIER));

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[var(--text-link)]" />
          Mô phỏng: Authorization Code + PKCE
        </div>
        <button
          type="button"
          onClick={() => setStep(0)}
          className="px-2 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-mono-ui text-[var(--ink-secondary)] cursor-pointer inline-flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Từ đầu
        </button>
      </div>

      <label className="flex items-center gap-2 font-mono-ui text-xs text-[var(--ink-secondary)] cursor-pointer">
        <input type="checkbox" checked={attacker} onChange={(e) => setAttacker(e.target.checked)} />
        <Skull className="w-4 h-4 text-[var(--text-danger)]" />
        Kẻ tấn công đánh cắp authorization code ở bước 4
      </label>

      <ol className="space-y-2 font-mono-ui text-xs">
        {STEPS.map((s, i) => (
          <li
            key={s.title}
            className={`p-3 rounded-xl border ${
              i === step
                ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)]'
                : i < step
                  ? 'bg-[var(--bg-surface)] border-[var(--border-subtle)] opacity-80'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] opacity-40'
            }`}
          >
            <div className="font-bold text-[var(--ink-primary)]">{s.title}</div>
            {i <= step && <pre className="mt-1 whitespace-pre-wrap text-[var(--ink-secondary)]">{s.detail}</pre>}
          </li>
        ))}
      </ol>

      {done && (
        <div
          className={`p-3 rounded-xl border flex items-start gap-2 font-mono-ui text-xs ${
            ok
              ? 'bg-[var(--accent-mint-soft)] border-emerald-600 text-[var(--text-success)]'
              : 'bg-[var(--accent-rose-soft)] border-rose-600 text-[var(--text-danger)]'
          }`}
        >
          {ok ? <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" /> : <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />}
          <span>
            {ok
              ? `200 OK — app gửi đúng code_verifier, hash khớp challenge → cấp access_token.`
              : `400 invalid_grant — kẻ tấn công có code nhưng KHÔNG có code_verifier (chỉ app thật biết) → hash không khớp, bị từ chối.`}
          </span>
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          disabled={step === 0}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          className="btn-framed px-3 py-2 text-xs font-bold disabled:opacity-40"
        >
          Lùi
        </button>
        <button
          type="button"
          disabled={done}
          onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
          className="btn-framed px-3 py-2 text-xs bg-[var(--accent-blue)] text-[var(--ink-primary)] font-bold disabled:opacity-40"
        >
          Bước tiếp
        </button>
      </div>
    </div>
  );
}
