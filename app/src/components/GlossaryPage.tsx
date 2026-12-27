import { useEffect, useMemo, useState } from 'react';
import { BookMarked, Search, ArrowRight } from 'lucide-react';
import { GLOSSARY_TERMS } from '../content/glossary';

interface GlossaryPageProps {
  initialQuery?: string;
  onOpenLesson: (slug: string) => void;
}

const normVi = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

export function GlossaryPage({ initialQuery = '', onOpenLesson }: GlossaryPageProps) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<string>('Tất cả');

  useEffect(() => {
    setQuery(initialQuery);
    if (initialQuery) setCategory('Tất cả');
  }, [initialQuery]);

  const categories = useMemo(() => {
    const set = new Set(GLOSSARY_TERMS.map((t) => t.category));
    return ['Tất cả', ...Array.from(set)];
  }, []);

  const filtered = useMemo(() => {
    const q = normVi(query.trim());
    return GLOSSARY_TERMS.filter((t) => {
      if (category !== 'Tất cả' && t.category !== category) return false;
      if (!q) return true;
      return (
        normVi(t.term).includes(q) ||
        normVi(t.viTitle).includes(q) ||
        normVi(t.definition).includes(q) ||
        (t.aliases ?? []).some((a) => normVi(a).includes(q))
      );
    });
  }, [query, category]);

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
      <div className="card-framed p-5 space-y-3">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          <BookMarked className="w-4 h-4" />
          Từ điển thuật ngữ ({GLOSSARY_TERMS.length} mục)
        </div>
        <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
          Tra cứu nhanh thuật ngữ mạng & web
        </h1>
        <div className="flex flex-col gap-3">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm DNS, TCP, NAT, TTFB, Socket..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] text-sm text-[var(--ink-primary)] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono-ui border cursor-pointer transition ${
                  category === cat
                    ? 'bg-[var(--accent-lavender)] border-[var(--border-strong)] font-bold'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {filtered.map((item) => (
          <div key={item.term} className="card-paper p-4 flex flex-col justify-between gap-2.5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-ui text-sm font-bold text-[var(--ink-primary)]">
                  {item.term}
                </span>
                <span className="font-mono-ui text-[10px] px-2 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--ink-muted)]">
                  {item.category}
                </span>
              </div>
              <div className="text-xs font-semibold text-[var(--ink-secondary)] mt-0.5">
                {item.viTitle}
              </div>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)]">
                {item.definition}
              </p>
            </div>
            {item.lessonSlug && (
              <button
                type="button"
                onClick={() => onOpenLesson(item.lessonSlug!)}
                className="self-start inline-flex items-center gap-1 text-xs font-mono-ui font-semibold text-[var(--text-link)] hover:underline cursor-pointer"
              >
                Xem trong bài học <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
