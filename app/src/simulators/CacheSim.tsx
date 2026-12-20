import { useState } from 'react';
import { RefreshCw, Zap } from 'lucide-react';

export interface CacheSimResult {
  outcome: 'CACHE_HIT_LOCAL' | 'REVALIDATED_304' | 'FETCHED_200';
  ms: number;
  bytes: number;
  detail: string;
}

export function simulateCacheRequest(
  ageSeconds: number,
  maxAgeSeconds: number,
  serverChanged: boolean
): CacheSimResult {
  if (ageSeconds < maxAgeSeconds) {
    return {
      outcome: 'CACHE_HIT_LOCAL',
      ms: 2,
      bytes: 0,
      detail: `Còn hạn (${ageSeconds}s < max-age ${maxAgeSeconds}s) → Lấy thẳng từ Cache (0 bytes mạng, 2 ms)!`,
    };
  }
  if (!serverChanged) {
    return {
      outcome: 'REVALIDATED_304',
      ms: 35,
      bytes: 250,
      detail: `Hết hạn max-age → Gửi If-None-Match (ETag) hỏi server → Nội dung chưa đổi → Server trả 304 Not Modified (chỉ ~250 B header)!`,
    };
  }
  return {
    outcome: 'FETCHED_200',
    ms: 185,
    bytes: 420_000,
    detail: `Hết hạn & file trên server đã có bản mới → Server trả 200 OK kèm ETag mới và tải lại đủ 420 KB!`,
  };
}

export function CacheSim() {
  const [maxAge, setMaxAge] = useState(60);
  const [age, setAge] = useState(20);
  const [serverChanged, setServerChanged] = useState(false);

  const res = simulateCacheRequest(age, maxAge, serverChanged);

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
          <Zap className="w-4 h-4 text-emerald-500" />
          Mô phỏng: HTTP Cache (<code>Cache-Control: max-age</code> &amp; <code>ETag / 304</code>)
        </div>
        <span className="font-mono-ui text-xs font-bold px-2.5 py-0.5 rounded-full bg-[var(--accent-mint-soft)] border border-emerald-500">
          {res.ms} ms · {(res.bytes / 1000).toFixed(res.bytes < 1000 ? 2 : 0)} KB
        </span>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 text-xs font-mono-ui">
        <div>
          <label className="block text-[var(--ink-secondary)] mb-1">
            <code>Cache-Control: max-age={maxAge}</code> giây
          </label>
          <input
            type="range"
            min={0}
            max={120}
            step={10}
            value={maxAge}
            onChange={(e) => setMaxAge(Number(e.target.value))}
            className="w-full accent-emerald-500"
          />
        </div>
        <div>
          <label className="block text-[var(--ink-secondary)] mb-1">
            Thời gian đã trôi qua từ lần tải trước: <strong>{age} giây</strong>
          </label>
          <input
            type="range"
            min={0}
            max={120}
            step={5}
            value={age}
            onChange={(e) => setAge(Number(e.target.value))}
            className="w-full accent-blue-500"
          />
        </div>
      </div>

      <label className="inline-flex items-center gap-2 text-xs font-mono-ui cursor-pointer">
        <input
          type="checkbox"
          checked={serverChanged}
          onChange={(e) => setServerChanged(e.target.checked)}
        />
        <RefreshCw className="w-3.5 h-3.5" />
        File trên Server đã được cập nhật phiên bản mới (ETag thay đổi)
      </label>

      <div
        className={`rounded-xl p-3.5 border text-xs sm:text-sm font-mono-ui ${
          res.outcome === 'CACHE_HIT_LOCAL'
            ? 'bg-[var(--accent-mint-soft)] border-emerald-600'
            : res.outcome === 'REVALIDATED_304'
              ? 'bg-[var(--accent-blue-soft)] border-blue-500'
              : 'bg-[var(--accent-peach-soft)] border-amber-500'
        }`}
      >
        <div className="font-bold text-[var(--ink-primary)] mb-1">
          Kết quả: {res.outcome === 'CACHE_HIT_LOCAL' ? '⚡ DISK / MEMORY CACHE HIT' : res.outcome === 'REVALIDATED_304' ? '✓ 304 NOT MODIFIED (ETag khớp)' : '⬇ 200 OK (Tải mới hoàn toàn)'}
        </div>
        <div className="font-sans text-[var(--ink-secondary)]">{res.detail}</div>
      </div>
    </div>
  );
}
