import type { Step } from '../types';

interface StepTimelineProps {
  steps: Step[];
  currentIndex: number;
  maxReached: number;
  onSelect: (index: number) => void;
}

export function StepTimeline({
  steps,
  currentIndex,
  maxReached,
  onSelect,
}: StepTimelineProps) {
  return (
    <div className="rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3">
      <div className="flex items-center justify-between text-[11px] font-mono-ui uppercase tracking-wider text-[var(--ink-muted)] mb-2.5">
        <span>Trong bài này</span>
        <span>
          Bước {currentIndex + 1} / {steps.length}
        </span>
      </div>

      {/* Connected node stepper inspired by Designed to Scale */}
      <div className="relative flex items-start justify-between gap-1 overflow-x-auto pb-0.5">
        {steps.map((step, idx) => {
          const isCurrent = idx === currentIndex;
          const isVisited = idx <= maxReached;
          const isLast = idx === steps.length - 1;

          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelect(idx)}
              className="group relative flex-1 min-w-[72px] flex flex-col items-center text-center cursor-pointer focus:outline-none"
            >
              {/* Connecting line to next step */}
              {!isLast && (
                <span
                  aria-hidden="true"
                  className="absolute top-[13px] left-[calc(50%+14px)] right-[calc(-50%+14px)] h-[1.5px]"
                  style={{
                    backgroundColor:
                      idx < maxReached ? 'var(--accent-mint)' : 'var(--border-subtle)',
                  }}
                />
              )}

              {/* Step circle */}
              <span
                className={`relative z-10 w-7 h-7 rounded-full inline-flex items-center justify-center font-mono-ui text-xs font-bold border-[1.5px] transition ${
                  isCurrent
                    ? 'bg-[var(--accent-mint)] border-[var(--border-strong)] text-[var(--ink-primary)] scale-110 shadow-sm'
                    : isVisited
                      ? 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--ink-primary)] group-hover:bg-[var(--accent-mint-soft)]'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--ink-muted)] group-hover:border-[var(--border-strong)]'
                }`}
              >
                {idx + 1}
              </span>

              {/* Short label */}
              <span
                className={`mt-1.5 text-[11px] leading-tight line-clamp-1 px-0.5 transition ${
                  isCurrent
                    ? 'font-bold text-[var(--ink-primary)]'
                    : isVisited
                      ? 'font-medium text-[var(--ink-secondary)]'
                      : 'text-[var(--ink-muted)] group-hover:text-[var(--ink-secondary)]'
                }`}
              >
                {step.shortTitle}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
