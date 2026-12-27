import { Sparkles, Globe } from 'lucide-react';
import type { Lesson } from '../types';
import { RichText } from './RichText';

interface RealWorldViewProps {
  lesson: Lesson;
  onNavigateGlossary: (term: string) => void;
  onNextTab: () => void;
}

export function RealWorldView({ lesson, onNavigateGlossary, onNextTab }: RealWorldViewProps) {
  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="card-paper p-5">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          <Globe className="w-4 h-4" />
          Trong đời thật
        </div>
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          Lý thuyết vừa học đang diễn ra mỗi ngày trên các ứng dụng bạn dùng hằng ngày như thế nào?
        </p>
      </div>

      <div className="grid gap-4">
        {lesson.realWorld.map((item, idx) => (
          <article key={idx} className="card-framed p-5 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-ui text-xs font-bold px-2.5 py-0.5 rounded-full bg-[var(--accent-peach)] border border-[var(--border-strong)] text-[var(--ink-primary)]">
                <RichText text={item.app} interactive={false} />
              </span>
              <span className="font-mono-ui text-[11px] px-2 py-0.5 rounded-md bg-[var(--bg-surface)] text-[var(--ink-muted)]">
                <RichText text={item.tag} interactive={false} />
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-[var(--ink-primary)]">
              <RichText text={item.title} interactive={false} />
            </h3>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--ink-secondary)]">
              <RichText text={item.story} onNavigateGlossary={onNavigateGlossary} />
            </p>
            <div className="rounded-lg p-3 bg-[var(--accent-mint-soft)] border border-[var(--accent-mint)] flex items-start gap-2">
              <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-[var(--text-success)]" />
              <div className="text-xs sm:text-sm text-[var(--ink-primary)] leading-relaxed">
                <strong className="font-mono-ui">Bài học rút ra: </strong>
                <RichText text={item.takeaway} onNavigateGlossary={onNavigateGlossary} />
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNextTab}
          className="btn-framed px-4 py-2.5 text-xs bg-[var(--accent-mint)] text-[var(--ink-primary)]"
        >
          Tiếp: Thực hành (Lab) →
        </button>
      </div>
    </div>
  );
}
