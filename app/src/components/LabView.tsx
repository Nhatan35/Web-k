import { useRef, useState } from 'react';
import { Check, CheckCircle2, Circle, Copy, FolderOpen, Play, Terminal, Wrench } from 'lucide-react';
import type { Lesson } from '../types';
import { RichText } from './RichText';
import { PacketJourneySim } from '../simulators/PacketJourneySim';
import { TcpHandshakeSim } from '../simulators/TcpHandshakeSim';
import { DnsResolverSim } from '../simulators/DnsResolverSim';
import { NatCidrSim } from '../simulators/NatCidrSim';
import { HttpBuilderSim } from '../simulators/HttpBuilderSim';
import { StatusDetectiveSim } from '../simulators/StatusDetectiveSim';
import { CookieInspectorSim } from '../simulators/CookieInspectorSim';
import { TlsHandshakeSim } from '../simulators/TlsHandshakeSim';
import { CorsPlaygroundSim } from '../simulators/CorsPlaygroundSim';
import { CacheSim } from '../simulators/CacheSim';
import { RealtimeCompareSim } from '../simulators/RealtimeCompareSim';
import { JwtDecoderSim } from '../simulators/JwtDecoderSim';
import { LoadBalancerSim } from '../simulators/LoadBalancerSim';
import { RetryIdempotencySim } from '../simulators/RetryIdempotencySim';
import { RateLimiterSim } from '../simulators/RateLimiterSim';
import { WebSocketHeartbeatSim } from '../simulators/WebSocketHeartbeatSim';
import { OAuthPkceSim } from '../simulators/OAuthPkceSim';
import { SagaCompensationSim } from '../simulators/SagaCompensationSim';
import { CircuitBreakerSim } from '../simulators/CircuitBreakerSim';
import { XssDemoSim } from '../simulators/XssDemoSim';
import { SqliDemoSim } from '../simulators/SqliDemoSim';
import { RenderStrategySim } from '../simulators/RenderStrategySim';
import { QueueDlqSim } from '../simulators/QueueDlqSim';
import { WaterfallLatencySim } from '../simulators/WaterfallLatencySim';
import { WebhookHmacSim } from '../simulators/WebhookHmacSim';
import { SecurityHeadersSim } from '../simulators/SecurityHeadersSim';
import { RangeAbrSim } from '../simulators/RangeAbrSim';
import { InteractiveTerminal } from './InteractiveTerminal';

interface LabViewProps {
  lesson: Lesson;
  persistedTerminalTags?: string[];
  persistedCheckedSteps?: number[];
  onToggleStepChecked?: (stepIdx: number) => void;
  onCompleteTerminalTag?: (tag: string) => void;
  onNavigateGlossary: (term: string) => void;
  onNextTab: () => void;
}

function detectCommandKind(command: string): 'terminal' | 'console' | 'browser-url' {
  const t = command.trim();
  if (/^chrome:\/\//i.test(t)) return 'browser-url';
  if (/^(fetch\(|const\s+|let\s+|navigator\.|document\.|localStorage\.|window\.|console\.|PublicKeyCredential\.|new\s+WebSocket\()/.test(t)) {
    return 'console';
  }
  return 'terminal';
}

function CopyCommand({
  command,
  expectedOutput,
  onRunInTerminal,
}: {
  command: string;
  expectedOutput?: string;
  onRunInTerminal: (cmd: string, expectedOutput?: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const kind = detectCommandKind(command);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const label =
    kind === 'browser-url'
      ? 'Thanh địa chỉ Chrome'
      : kind === 'console'
        ? 'Chrome DevTools Console (F12)'
        : 'PowerShell / Terminal';

  return (
    <div className="rounded-lg overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-code)]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-[11px] font-mono-ui text-[var(--ink-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <Terminal className="w-3.5 h-3.5" />
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          {kind === 'terminal' && (
            <button
              type="button"
              onClick={() => onRunInTerminal(command, expectedOutput)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--accent-mint-soft)] border border-emerald-600/40 hover:brightness-95 text-[var(--ink-primary)] cursor-pointer font-semibold"
              title="Chạy thử ngay trong khung Terminal phía trên"
            >
              <Play className="w-3 h-3 text-[var(--text-success)]" />
              Chạy thử ngay
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-[var(--bg-card)] text-[var(--ink-primary)] cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-[var(--text-success)]" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Đã copy' : 'Copy'}
          </button>
        </div>
      </div>
      <pre className="p-3 overflow-x-auto text-xs sm:text-[13px] font-mono-ui text-[var(--ink-primary)] m-0">
        <code>{command}</code>
      </pre>
    </div>
  );
}

export function LabView({
  lesson,
  persistedTerminalTags = [],
  persistedCheckedSteps,
  onToggleStepChecked,
  onCompleteTerminalTag,
  onNavigateGlossary,
  onNextTab,
}: LabViewProps) {
  const { lab, simulator } = lesson;
  const [extCmd, setExtCmd] = useState<{ cmd: string; expectedOutput?: string; seq: number } | null>(null);
  const [localChecked, setLocalChecked] = useState<Record<number, boolean>>({});
  const termAnchorRef = useRef<HTMLDivElement | null>(null);

  const isStepChecked = (idx: number) =>
    persistedCheckedSteps ? persistedCheckedSteps.includes(idx) : !!localChecked[idx];

  const toggleChecked = (idx: number) => {
    if (onToggleStepChecked) {
      onToggleStepChecked(idx);
    } else {
      setLocalChecked((prev) => ({ ...prev, [idx]: !prev[idx] }));
    }
  };

  const checkedCount = lab.steps.filter((_, idx) => isStepChecked(idx)).length;

  const handleRunFromStep = (cmd: string, expectedOutput?: string) => {
    setExtCmd((prev) => ({ cmd, expectedOutput, seq: (prev?.seq ?? 0) + 1 }));
    termAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Interactive Simulator if available */}
      {simulator === 'packet-journey' && <PacketJourneySim />}
      {simulator === 'tcp-handshake' && <TcpHandshakeSim />}
      {simulator === 'dns-resolver' && <DnsResolverSim />}
      {simulator === 'nat-cidr' && <NatCidrSim />}
      {simulator === 'http-builder' && <HttpBuilderSim />}
      {simulator === 'status-detective' && <StatusDetectiveSim />}
      {simulator === 'cookie-inspector' && <CookieInspectorSim />}
      {simulator === 'tls-handshake' && <TlsHandshakeSim />}
      {simulator === 'cors-playground' && <CorsPlaygroundSim />}
      {simulator === 'cache-sim' && <CacheSim />}
      {simulator === 'realtime-compare' && <RealtimeCompareSim />}
      {simulator === 'jwt-decoder' && <JwtDecoderSim />}
      {simulator === 'lb-sim' && <LoadBalancerSim />}
      {simulator === 'retry-idempotency' && <RetryIdempotencySim />}
      {simulator === 'rate-limiter' && <RateLimiterSim />}
      {simulator === 'websocket-heartbeat' && <WebSocketHeartbeatSim />}
      {simulator === 'oauth-pkce' && <OAuthPkceSim />}
      {simulator === 'saga-compensation' && <SagaCompensationSim />}
      {simulator === 'circuit-breaker' && <CircuitBreakerSim />}
      {simulator === 'xss-demo' && <XssDemoSim />}
      {simulator === 'sqli-demo' && <SqliDemoSim />}
      {simulator === 'render-strategy' && <RenderStrategySim />}
      {simulator === 'queue-dlq' && <QueueDlqSim />}
      {simulator === 'waterfall-latency' && <WaterfallLatencySim />}
      {simulator === 'webhook-hmac' && <WebhookHmacSim />}
      {simulator === 'security-headers' && <SecurityHeadersSim />}
      {simulator === 'range-abr' && <RangeAbrSim />}

      {/* Built-in Interactive PowerShell Terminal right in the lesson */}
      <div ref={termAnchorRef}>
        <InteractiveTerminal
          key={lesson.slug}
          lessonSlug={lesson.slug}
          persistedTags={persistedTerminalTags}
          onCompleteTag={onCompleteTerminalTag}
          externalCommand={extCmd}
        />
      </div>

      {/* Lab overview */}
      <div className="card-paper p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            <Wrench className="w-4 h-4" />
            Thực hành trên máy thật (Windows)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {lab.tools.map((t) => (
              <span
                key={t}
                className="font-mono-ui text-[11px] px-2 py-0.5 rounded-md bg-[var(--accent-blue-soft)] border border-[var(--accent-blue)] text-[var(--ink-primary)]"
              >
                <RichText text={t} interactive={false} />
              </span>
            ))}
          </div>
        </div>
        <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--ink-secondary)]">
          <RichText text={lab.summary} onNavigateGlossary={onNavigateGlossary} />
        </p>
        {lab.folderPath && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--accent-lavender-soft)] border border-[var(--accent-lavender)] text-xs font-mono-ui text-[var(--ink-primary)]">
            <FolderOpen className="w-4 h-4 shrink-0" />
            Thư mục code lab: <strong>{lab.folderPath}</strong>
          </div>
        )}
      </div>

      {/* Steps */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs font-mono-ui text-[var(--ink-muted)] px-1">
          <span>Các bước thực hành tay ({lab.steps.length} bước)</span>
          <span>
            Đã tick xong: <strong className="text-[var(--ink-primary)]">{checkedCount}/{lab.steps.length}</strong>
          </span>
        </div>
        {lab.steps.map((step, idx) => {
          const isDone = isStepChecked(idx);
          return (
            <div
              key={idx}
              className={`card-paper p-5 space-y-3 transition ${
                isDone ? 'border-emerald-600/50 bg-[var(--accent-mint-soft)]/35' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-full bg-[var(--accent-mint)] border border-[var(--border-strong)] font-mono-ui text-xs font-bold inline-flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <h3 className="text-base font-bold text-[var(--ink-primary)]">
                    <RichText text={step.title} interactive={false} />
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => toggleChecked(idx)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-mono-ui cursor-pointer shrink-0 transition ${
                    isDone
                      ? 'bg-[var(--accent-mint)] border-[var(--border-strong)] text-[var(--ink-primary)] font-bold'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="w-3.5 h-3.5 text-[var(--text-success)]" /> : <Circle className="w-3.5 h-3.5" />}
                  {isDone ? 'Đã làm' : 'Đánh dấu xong'}
                </button>
              </div>
              <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                <RichText text={step.instruction} onNavigateGlossary={onNavigateGlossary} />
              </p>
              {step.command && (
                <CopyCommand
                  command={step.command}
                  expectedOutput={step.expectedOutput}
                  onRunInTerminal={handleRunFromStep}
                />
              )}
              {step.expectedOutput && (
                <div className="rounded-lg p-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono-ui text-[var(--ink-secondary)]">
                  <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)] mb-1">
                    Kết quả mong đợi
                  </div>
                  <pre className="m-0 whitespace-pre-wrap overflow-x-auto font-mono-ui leading-relaxed">
                    <code>{step.expectedOutput}</code>
                  </pre>
                </div>
              )}
              {step.tip && (
                <div className="text-xs text-[var(--ink-secondary)] bg-[var(--accent-peach-soft)] border border-[var(--accent-peach)] rounded-lg px-3 py-2">
                  <strong className="font-mono-ui">Mẹo: </strong>
                  <RichText text={step.tip} onNavigateGlossary={onNavigateGlossary} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Reflection */}
      {lab.reflectionQuestions.length > 0 && (
        <div className="card-paper p-5 space-y-2">
          <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Câu hỏi tự suy ngẫm sau khi làm lab
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--ink-secondary)]">
            {lab.reflectionQuestions.map((q, idx) => (
              <li key={idx}>
                <RichText text={q} onNavigateGlossary={onNavigateGlossary} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNextTab}
          className="btn-framed px-4 py-2.5 text-xs bg-[var(--accent-mint)] text-[var(--ink-primary)]"
        >
          Tiếp: Kiểm tra & Tình huống →
        </button>
      </div>
    </div>
  );
}
