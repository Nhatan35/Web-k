import { ArrowLeft, ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import type { Callout, Step, StepPhase } from '../types';
import { RichText } from './RichText';

interface StepPanelProps {
  step: Step;
  stepIndex: number;
  totalSteps: number;
  nextStepTitle?: string;
  outcomes: string[];
  diagramCompleted: boolean;
  onPrev: () => void;
  onNext: () => void;
  onGoToTheory: () => void;
  onNavigateGlossary?: (term: string) => void;
}

const PHASE_META: Record<StepPhase, { label: string; bg: string }> = {
  problem: { label: 'VẤN ĐỀ', bg: 'var(--accent-rose-soft)' },
  setup: { label: 'CHUẨN BỊ', bg: 'var(--accent-blue-soft)' },
  solution: { label: 'GIẢI PHÁP', bg: 'var(--accent-mint-soft)' },
  recap: { label: 'TÓM TẮT', bg: 'var(--accent-lavender-soft)' },
};

const CALLOUT_META: Record<
  Callout['kind'],
  { defaultTitle: string; bg: string; border: string }
> = {
  key: {
    defaultTitle: 'Ý CHÍNH',
    bg: 'var(--accent-lavender-soft)',
    border: 'var(--accent-lavender)',
  },
  good: {
    defaultTitle: 'NÊN BIẾT',
    bg: 'var(--accent-blue-soft)',
    border: 'var(--accent-blue)',
  },
  changed: {
    defaultTitle: 'ĐIỀU GÌ ĐÃ ĐỔI',
    bg: 'var(--accent-mint-soft)',
    border: 'var(--accent-mint)',
  },
  myth: {
    defaultTitle: 'HAY HIỂU LẦM',
    bg: 'var(--accent-peach-soft)',
    border: 'var(--accent-peach)',
  },
};

export function StepPanel({
  step,
  stepIndex,
  totalSteps,
  nextStepTitle,
  outcomes,
  diagramCompleted,
  onPrev,
  onNext,
  onGoToTheory,
  onNavigateGlossary,
}: StepPanelProps) {
  const phase = PHASE_META[step.phase];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;

  return (
    <aside className="flex flex-col justify-between gap-4 rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 xl:min-h-[590px]">
      <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono-ui text-xs font-semibold text-[var(--ink-muted)]">
          BƯỚC {stepIndex + 1} / {totalSteps}
        </span>
        <span
          className="font-mono-ui text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-[var(--border-strong)]"
          style={{ backgroundColor: phase.bg }}
        >
          {phase.label}
        </span>
      </div>

      {/* Step title & body */}
      <div>
        <h2 className="text-lg font-bold text-[var(--ink-primary)] leading-snug">
          <RichText text={step.title} interactive={false} />
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          <RichText text={step.body} onNavigateGlossary={onNavigateGlossary} />
        </p>
      </div>

      {/* Callouts */}
      {step.callouts && step.callouts.length > 0 && (
        <div className="flex flex-col gap-2.5">
          {step.callouts.map((c, idx) => {
            const meta = CALLOUT_META[c.kind];
            return (
              <div
                key={idx}
                className="rounded-lg p-3 border-[1.5px]"
                style={{
                  backgroundColor: meta.bg,
                  borderColor: meta.border,
                }}
              >
                <div className="font-mono-ui text-[11px] font-bold tracking-wider uppercase text-[var(--ink-primary)]">
                  <RichText text={c.title ?? meta.defaultTitle} interactive={false} />
                </div>
                <div className="mt-1 text-xs sm:text-[13px] leading-relaxed text-[var(--ink-primary)]">
                  <RichText text={c.text} onNavigateGlossary={onNavigateGlossary} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      </div>

      {/* Bottom: Controls + Outcomes checklist */}
      <div className="space-y-4">
      {/* Prev / Next Controls */}
      <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrev}
            disabled={isFirst}
            className="btn-framed px-3 py-2 text-xs bg-[var(--bg-surface)] text-[var(--ink-primary)] inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Trước
          </button>
          {!isLast ? (
            <button
              type="button"
              onClick={onNext}
              className="btn-framed flex-1 px-3 py-2 text-xs bg-[var(--accent-mint)] text-[var(--ink-primary)] inline-flex items-center justify-center gap-1.5"
            >
              <span className="truncate">Tiếp: {nextStepTitle}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoToTheory}
              className="btn-framed flex-1 px-3 py-2 text-xs bg-[var(--accent-lavender)] text-[var(--ink-primary)] inline-flex items-center justify-center gap-1.5"
            >
              <span>Đọc sâu lý thuyết</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}
        </div>
        <div className="flex items-center justify-between text-[11px] font-mono-ui text-[var(--ink-muted)]">
          <span>← → chuyển bước</span>
          <span>R phát lại · Space tạm dừng</span>
        </div>
      </div>

      {/* Outcomes checklist */}
      <div className="pt-3 border-t border-[var(--border-subtle)]">
        <div className="font-mono-ui text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-2">
          Bạn sẽ học được
        </div>
        <ul className="space-y-1.5">
          {outcomes.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 text-xs leading-relaxed text-[var(--ink-secondary)]"
            >
              {diagramCompleted ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--text-success)] mt-0.5" />
              ) : (
                <Circle className="w-4 h-4 shrink-0 text-[var(--ink-muted)] mt-0.5" />
              )}
              <span>
                <RichText text={item} onNavigateGlossary={onNavigateGlossary} />
              </span>
            </li>
          ))}
        </ul>
      </div>
      </div>
    </aside>
  );
}
