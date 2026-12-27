import { useEffect, useState } from 'react';
import { Briefcase, ChevronDown, ChevronUp, Target } from 'lucide-react';
import type { Lesson, PracticalGoal } from '../types';
import { RichText } from './RichText';

function resolvePracticalGoal(lesson: Lesson): PracticalGoal {
  if (lesson.practicalGoal) return lesson.practicalGoal;

  // Smart fallback for modules awaiting deep rewrite so 69/69 lessons always show goal & applications
  const apps = lesson.realWorld.slice(0, 2).map((rw) => ({
    situation: `${rw.app} — ${rw.tag}`,
    howYouUseIt: rw.takeaway,
  }));
  if (apps.length < 3) {
    for (const out of lesson.outcomes) {
      if (apps.length >= 3) break;
      apps.push({
        situation: 'Áp dụng trực tiếp khi làm dự án',
        howYouUseIt: out,
      });
    }
  }
  return {
    goal: lesson.subtitle,
    applications: apps,
    usedBy: ['Frontend', 'Backend', 'Full-stack', 'QA / BA'],
  };
}

interface PracticalGoalCardProps {
  lesson: Lesson;
  defaultExpanded?: boolean;
  /** Ultra-compact 1-row bar on Tab ① so 100% of the 3D diagram stays above the fold */
  compactBar?: boolean;
  onNavigateGlossary?: (term: string) => void;
}

export function PracticalGoalCard({
  lesson,
  defaultExpanded = false,
  compactBar = false,
  onNavigateGlossary,
}: PracticalGoalCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const data = resolvePracticalGoal(lesson);

  useEffect(() => {
    setExpanded(defaultExpanded);
  }, [defaultExpanded, lesson.slug]);

  return (
    <section
      aria-label="Mục tiêu và ứng dụng thực tế của bài học"
      className="rounded-xl border-[1.5px] border-[var(--accent-blue)] bg-[var(--accent-blue-soft)] overflow-hidden"
    >
      {/* Header row: ultra-compact single strip on Tab ① when collapsed */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 ${
          compactBar && !expanded ? 'px-3.5 py-2' : 'px-4 py-3 items-start gap-2.5'
        }`}
      >
        <div className={`flex-1 min-w-[220px] ${compactBar && !expanded ? 'flex flex-wrap items-center gap-x-2.5 gap-y-1' : 'space-y-1'}`}>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1.5 font-mono-ui text-[11px] font-bold uppercase tracking-wider text-[var(--ink-primary)]">
              <Target className="w-3.5 h-3.5 text-[var(--text-link)] shrink-0" />
              Mục tiêu bài {lesson.code}
            </span>
            {(!compactBar || expanded) && (
              <div className="flex flex-wrap gap-1">
                {data.usedBy.map((role) => (
                  <span
                    key={role}
                    className="font-mono-ui text-[10px] px-2 py-0.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--ink-secondary)]"
                  >
                    {role}
                  </span>
                ))}
              </div>
            )}
          </div>
          <p
            className={`text-xs text-[var(--ink-primary)] leading-snug m-0 ${
              compactBar && !expanded ? 'line-clamp-1 flex-1 min-w-[200px]' : 'sm:text-sm leading-relaxed'
            }`}
          >
            {(!compactBar || expanded) && <strong className="font-mono-ui text-xs">Mục tiêu: </strong>}
            <RichText text={data.goal} onNavigateGlossary={onNavigateGlossary} />
          </p>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] font-mono-ui text-[11px] font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Briefcase className="w-3 h-3 text-[var(--text-link)]" />
          {expanded ? 'Thu gọn ứng dụng' : `Xem ${data.applications.length} ứng dụng thực tế`}
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Concrete Real-World Applications grid */}
      {expanded && (
        <div className="px-4 pb-3.5 pt-1 border-t border-[var(--border-subtle)]/60">
          <div className="font-mono-ui text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-2">
            Học xong dùng vào việc gì ngoài đời thật / khi đi làm?
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {data.applications.map((app, idx) => (
              <div
                key={idx}
                className="rounded-xl p-3 bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-1 text-xs"
              >
                <div className="font-semibold text-[var(--ink-primary)] leading-snug">
                  <span className="font-mono-ui text-[var(--text-link)] mr-1">#{idx + 1}</span>
                  <RichText text={app.situation} interactive={false} />
                </div>
                <p className="text-[var(--ink-secondary)] leading-relaxed m-0">
                  <RichText text={app.howYouUseIt} onNavigateGlossary={onNavigateGlossary} />
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
