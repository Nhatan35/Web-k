import { useMemo, useState } from 'react';
import { Film } from 'lucide-react';

export type NetProfile = '3g' | '4g' | 'wifi';

export interface RangeAbrResult {
  segmentIndex: number;
  startByte: number;
  endByte: number;
  contentLength: number;
  statusCode: 206 | 200;
  quality: '360p' | '720p' | '1080p';
  bitrateMbps: number;
  rangeHeader: string;
  contentRangeHeader: string;
  segmentUrl: string;
}

const TOTAL_FILE_BYTES = 120_000_000; // 120 MB video (120s @ 1MB/s)
const CHUNK_BYTES = 2_000_000; // 2 MB per 2-second seek chunk

export function computeRangeAbr(opts: {
  seekSec: number;
  network: NetProfile;
  etagChanged: boolean;
}): RangeAbrResult {
  const segmentIndex = Math.max(0, Math.floor(opts.seekSec / 4));
  const startByte = Math.min(TOTAL_FILE_BYTES - CHUNK_BYTES, opts.seekSec * 1_000_000);
  const endByte = Math.min(TOTAL_FILE_BYTES - 1, startByte + CHUNK_BYTES - 1);
  const contentLength = endByte - startByte + 1;

  const qualityMap: Record<NetProfile, { q: '360p' | '720p' | '1080p'; mbps: number }> = {
    '3g': { q: '360p', mbps: 0.8 },
    '4g': { q: '720p', mbps: 2.8 },
    wifi: { q: '1080p', mbps: 5.5 },
  };
  const { q, mbps } = qualityMap[opts.network];

  return {
    segmentIndex,
    startByte,
    endByte,
    contentLength: opts.etagChanged ? TOTAL_FILE_BYTES : contentLength,
    statusCode: opts.etagChanged ? 200 : 206,
    quality: q,
    bitrateMbps: mbps,
    rangeHeader: `Range: bytes=${startByte}-${endByte}`,
    contentRangeHeader: `Content-Range: bytes ${startByte}-${endByte}/${TOTAL_FILE_BYTES}`,
    segmentUrl: `/hls/${q}/seg_${String(segmentIndex).padStart(3, '0')}.m4s`,
  };
}

export function RangeAbrSim() {
  const [seekSec, setSeekSec] = useState(40);
  const [network, setNetwork] = useState<NetProfile>('4g');
  const [etagChanged, setEtagChanged] = useState(false);

  const res = useMemo(
    () => computeRangeAbr({ seekSec, network, etagChanged }),
    [seekSec, network, etagChanged]
  );

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
          <Film className="w-4 h-4 text-[var(--text-link)]" />
          Mô phỏng: HTTP Range 206 (Tua video) &amp; HLS Adaptive Bitrate (ABR)
        </div>
        <span className="font-mono-ui text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--accent-blue-soft)] border border-[var(--accent-blue)] text-[var(--ink-primary)]">
          HTTP {res.statusCode} · {res.quality} ({res.bitrateMbps} Mbps)
        </span>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
          <label className="block">
            <span className="font-mono-ui text-[var(--ink-secondary)]">
              Kéo tua tới giây: <strong className="text-[var(--ink-primary)]">{seekSec}s / 118s</strong> (Mảnh HLS #{res.segmentIndex})
            </span>
            <input
              type="range"
              min={0}
              max={116}
              step={4}
              value={seekSec}
              onChange={(e) => setSeekSec(Number(e.target.value))}
              className="w-full mt-1"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--ink-primary)]">
            <input
              type="checkbox"
              checked={etagChanged}
              onChange={(e) => setEtagChanged(e.target.checked)}
            />
            Giả lập file trên Server đổi ETag (lệch <code>If-Range</code>)
          </label>
        </div>

        <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
          <div className="font-mono-ui font-bold text-[10px] uppercase text-[var(--ink-muted)]">
            Chọn sóng mạng (ABR tự đổi độ phân giải)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: '3g', label: '3G yếu (1.2 Mbps) → 360p' },
                { id: '4g', label: '4G (8 Mbps) → 720p' },
                { id: 'wifi', label: 'Wi-Fi (50 Mbps) → 1080p' },
              ] as { id: NetProfile; label: string }[]
            ).map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setNetwork(n.id)}
                className={`px-2.5 py-1 rounded-lg border font-mono-ui cursor-pointer transition ${
                  network === n.id
                    ? 'bg-[var(--accent-mint)] border-[var(--border-strong)] font-bold text-[var(--ink-primary)]'
                    : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
                }`}
              >
                {n.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl p-3.5 bg-[var(--bg-code)] border border-[var(--border-subtle)] font-mono-ui text-xs space-y-1 text-[var(--ink-primary)]">
        <div className="text-[var(--ink-muted)]">// 1) Nếu tải bằng MP4 HTTP Range (RFC 9110):</div>
        <div>
          &gt; GET /video.mp4 | <strong>{res.rangeHeader}</strong> | If-Range: &quot;v3&quot;
        </div>
        <div
          className={
            res.statusCode === 206
              ? 'text-[var(--text-success)] font-bold'
              : 'text-[var(--text-danger)] font-bold'
          }
        >
          &lt; HTTP/2 {res.statusCode}{' '}
          {res.statusCode === 206
            ? `Partial Content | ${res.contentRangeHeader} | Content-Length: ${(res.contentLength / 1_000_000).toFixed(1)} MB`
            : 'OK (If-Range lệch ETag → Server trả lại nguyên file 120 MB để tránh ghép hỏng!)'}
        </div>
        <div className="pt-2 text-[var(--ink-muted)]">// 2) Nếu phát bằng HLS Adaptive Streaming (.m3u8):</div>
        <div>
          &gt; GET <strong>{res.segmentUrl}</strong> (tải mảnh 4 giây ở mức {res.quality} từ CDN Edge gần nhất!)
        </div>
      </div>
    </div>
  );
}
