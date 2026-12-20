import { AlertTriangle, BookOpen, ExternalLink, Lightbulb, Scale, ShieldAlert } from 'lucide-react';
import type { Lesson } from '../types';
import { FormattedBlock, RichText } from './RichText';

interface TheoryViewProps {
  lesson: Lesson;
  onNavigateGlossary: (term: string) => void;
  onNextTab: () => void;
}

export function TheoryView({ lesson, onNavigateGlossary, onNextTab }: TheoryViewProps) {
  const { theory } = lesson;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Layer 0: Beginner Everyday Analogy (Zero-prerequisite intuition) */}
      {theory.beginnerAnalogy && (
        <section className="rounded-2xl p-5 border-[1.5px] border-[var(--accent-mint)] bg-[var(--accent-mint-soft)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
              <Lightbulb className="w-4 h-4 text-amber-500" />
              Hiểu ngay trong 30 giây · Ví dụ đời thường (cho người mới tinh)
            </div>
            <span className="font-mono-ui text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--ink-secondary)]">
              Không cần biết trước về CNTT
            </span>
          </div>

          <div className="space-y-2">
            <h2 className="text-base sm:text-lg font-bold text-[var(--ink-primary)]">
              <RichText text={theory.beginnerAnalogy.headline} interactive={false} />
            </h2>
            <div className="text-sm sm:text-[15px] text-[var(--ink-primary)]">
              <FormattedBlock
                text={theory.beginnerAnalogy.story}
                onNavigateGlossary={onNavigateGlossary}
              />
            </div>
          </div>

          {/* 1-to-1 Everyday <-> Tech Mapping: Stacked cards on mobile (<sm), 3-column table on sm+ */}
          <div className="sm:hidden space-y-2.5">
            {theory.beginnerAnalogy.mapping.map((row, idx) => (
              <div
                key={idx}
                className="rounded-xl p-3.5 border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-1.5 text-xs"
              >
                <div className="font-semibold text-[var(--ink-primary)]">
                  <span className="font-mono-ui text-[10px] uppercase text-[var(--ink-muted)] block">
                    Trong đời thường
                  </span>
                  <RichText text={row.realLife} interactive={false} />
                </div>
                <div className="font-mono-ui font-semibold text-[var(--ink-primary)] pt-1 border-t border-[var(--border-subtle)]">
                  <span className="text-[10px] uppercase text-[var(--ink-muted)] block font-normal">
                    Trong thế giới Web
                  </span>
                  <RichText text={row.techConcept} onNavigateGlossary={onNavigateGlossary} />
                </div>
                <div className="text-[var(--ink-secondary)] leading-relaxed pt-1 border-t border-[var(--border-subtle)]">
                  <RichText text={row.meaning} onNavigateGlossary={onNavigateGlossary} />
                </div>
              </div>
            ))}
          </div>

          <div className="hidden sm:block rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-card)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[var(--bg-surface)] border-b-[1.5px] border-[var(--border-strong)]">
                    <th className="px-3.5 py-2 font-mono-ui font-bold text-[var(--ink-primary)] w-[29%]">
                      Trong đời thường
                    </th>
                    <th className="px-3.5 py-2 font-mono-ui font-bold text-[var(--ink-primary)] w-[28%]">
                      Trong thế giới Web
                    </th>
                    <th className="px-3.5 py-2 font-mono-ui font-bold text-[var(--ink-primary)]">
                      Hiểu nôm na là...
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {theory.beginnerAnalogy.mapping.map((row, idx) => (
                    <tr key={idx} className="border-b border-[var(--border-subtle)] last:border-b-0">
                      <td className="px-3.5 py-2.5 font-medium text-[var(--ink-primary)] align-top">
                        <RichText text={row.realLife} interactive={false} />
                      </td>
                      <td className="px-3.5 py-2.5 font-mono-ui font-semibold text-[var(--ink-primary)] align-top">
                        <RichText text={row.techConcept} onNavigateGlossary={onNavigateGlossary} />
                      </td>
                      <td className="px-3.5 py-2.5 text-[var(--ink-secondary)] align-top leading-relaxed">
                        <RichText text={row.meaning} onNavigateGlossary={onNavigateGlossary} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Layer 1 Header */}
      <div className="card-framed p-5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
            <BookOpen className="w-4 h-4" />
            Lớp 1 · Bản chất cốt lõi (First Principles)
          </div>
          <span className="font-mono-ui text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--accent-blue-soft)] border border-[var(--accent-blue)]">
            Hiểu TẠI SAO & CƠ CHẾ GỐC
          </span>
        </div>
        <p className="text-sm sm:text-base leading-relaxed text-[var(--ink-primary)]">
          <RichText text={theory.intro} onNavigateGlossary={onNavigateGlossary} />
        </p>
      </div>

      {/* Deep Theory Sections */}
      {theory.sections.map((sec, idx) => (
        <section key={idx} className="card-paper p-5 space-y-3">
          <h2 className="text-lg font-bold text-[var(--ink-primary)]">
            {idx + 1}. <RichText text={sec.heading} interactive={false} />
          </h2>
          {sec.paragraphs.map((p, pIdx) => (
            <p key={pIdx} className="text-sm sm:text-[15px] leading-relaxed text-[var(--ink-secondary)]">
              <RichText text={p} onNavigateGlossary={onNavigateGlossary} />
            </p>
          ))}
          {sec.bullets && sec.bullets.length > 0 && (
            <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-[15px] text-[var(--ink-secondary)]">
              {sec.bullets.map((b, bIdx) => (
                <li key={bIdx} className="leading-relaxed">
                  <RichText text={b} onNavigateGlossary={onNavigateGlossary} />
                </li>
              ))}
            </ul>
          )}
          {sec.table && (
            <div className="overflow-x-auto pt-1">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[var(--bg-surface)] border-b-[1.5px] border-[var(--border-strong)]">
                    {sec.table.headers.map((h, hIdx) => (
                      <th key={hIdx} className="px-3 py-2 font-mono-ui font-bold text-[var(--ink-primary)]">
                        <RichText text={h} interactive={false} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sec.table.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="border-b border-[var(--border-subtle)]">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-2 text-[var(--ink-secondary)] align-top">
                          <RichText text={cell} onNavigateGlossary={onNavigateGlossary} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {sec.code && (
            <div className="rounded-lg overflow-hidden border border-[var(--border-strong)]">
              <div className="flex items-center justify-between px-3 py-1.5 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-[11px] font-mono-ui text-[var(--ink-muted)]">
                <span>{sec.code.caption ?? sec.code.language}</span>
                <span className="uppercase">{sec.code.language}</span>
              </div>
              <pre className="p-3.5 overflow-x-auto bg-[var(--bg-code)] text-xs sm:text-[13px] font-mono-ui text-[var(--ink-primary)] leading-relaxed m-0">
                <code>{sec.code.content}</code>
              </pre>
            </div>
          )}
        </section>
      ))}

      {/* Layer 2: Edge Cases & Operational Impact */}
      {theory.edgeCases && theory.edgeCases.length > 0 && (
        <section className="rounded-xl p-5 border-[1.5px] border-[var(--accent-rose)] bg-[var(--accent-rose-soft)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              Lớp 2 · Góc khuất & Ngoại lệ Production (Edge Cases)
            </div>
            <span className="font-mono-ui text-[11px] text-[var(--ink-secondary)]">
              Nếu bỏ sót thì hệ thống chết ở đâu?
            </span>
          </div>
          <div className="space-y-3">
            {theory.edgeCases.map((ec, idx) => (
              <div
                key={idx}
                className="rounded-lg bg-[var(--bg-card)] p-4 border border-[var(--border-subtle)] space-y-2"
              >
                <h3 className="text-sm sm:text-base font-bold text-[var(--ink-primary)]">
                  #{idx + 1}. <RichText text={ec.title} interactive={false} />
                </h3>
                <div className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed">
                  <strong className="font-mono-ui text-[var(--ink-primary)]">Tình huống: </strong>
                  <RichText text={ec.scenario} onNavigateGlossary={onNavigateGlossary} />
                </div>
                <div className="text-xs sm:text-sm text-[var(--text-danger)] leading-relaxed">
                  <strong className="font-mono-ui">Hậu quả vận hành: </strong>
                  <RichText text={ec.impact} onNavigateGlossary={onNavigateGlossary} />
                </div>
                <div className="text-xs sm:text-sm text-[var(--text-success)] leading-relaxed">
                  <strong className="font-mono-ui">Cách phòng thủ chuẩn: </strong>
                  <RichText text={ec.mitigation} onNavigateGlossary={onNavigateGlossary} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Layer 3: Junior (Happy Path) vs Senior / Principal Engineer */}
      {theory.juniorVsSenior && theory.juniorVsSenior.length > 0 && (
        <section className="card-paper p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
              <Scale className="w-4 h-4" />
              Lớp 3 · Lỗi sai kinh điển: Tư duy Người mới vs Kỹ sư cấp cao
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[var(--bg-surface)] border-b-[1.5px] border-[var(--border-strong)]">
                  <th className="px-3 py-2 font-mono-ui font-bold w-[22%]">Khía cạnh</th>
                  <th className="px-3 py-2 font-mono-ui font-bold text-[var(--text-danger)] w-[39%]">
                    ✕ Người mới (chỉ nghĩ Happy Path)
                  </th>
                  <th className="px-3 py-2 font-mono-ui font-bold text-[var(--text-success)] w-[39%]">
                    ✓ Kỹ sư cấp cao (First Principles)
                  </th>
                </tr>
              </thead>
              <tbody>
                {theory.juniorVsSenior.map((row, idx) => (
                  <tr key={idx} className="border-b border-[var(--border-subtle)]">
                    <td className="px-3 py-2.5 font-semibold text-[var(--ink-primary)] align-top">
                      <RichText text={row.topic} interactive={false} />
                    </td>
                    <td className="px-3 py-2.5 text-[var(--ink-secondary)] align-top">
                      <RichText text={row.junior} onNavigateGlossary={onNavigateGlossary} />
                    </td>
                    <td className="px-3 py-2.5 text-[var(--ink-primary)] align-top">
                      <RichText text={row.senior} onNavigateGlossary={onNavigateGlossary} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Common Myths */}
      {theory.myths.length > 0 && (
        <section className="rounded-xl p-5 border-[1.5px] border-[var(--accent-peach)] bg-[var(--accent-peach-soft)] space-y-3">
          <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
            <AlertTriangle className="w-4 h-4" />
            Hiểu lầm thường gặp
          </div>
          <div className="space-y-3">
            {theory.myths.map((m, idx) => (
              <div key={idx} className="rounded-lg bg-[var(--bg-card)] p-3.5 border border-[var(--border-subtle)]">
                <div className="text-xs sm:text-sm font-semibold text-[var(--text-danger)]">
                  <span className="font-mono-ui font-bold">✕ HIỂU LẦM: </span>
                  <RichText text={m.myth} onNavigateGlossary={onNavigateGlossary} />
                </div>
                <div className="mt-1.5 text-sm text-[var(--ink-primary)] leading-relaxed">
                  <span className="font-mono-ui font-bold text-[var(--text-success)]">✓ SỰ THẬT: </span>
                  <RichText text={m.truth} onNavigateGlossary={onNavigateGlossary} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* References */}
      {theory.references.length > 0 && (
        <section className="card-paper p-4">
          <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-2">
            Nguồn chuẩn tham khảo (RFC / MDN)
          </div>
          <div className="flex flex-wrap gap-2">
            {theory.references.map((ref, idx) => (
              <a
                key={idx}
                href={ref.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono-ui bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--ink-primary)] transition"
              >
                <span><RichText text={ref.label} interactive={false} /></span>
                <ExternalLink className="w-3 h-3" />
              </a>
            ))}
          </div>
        </section>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNextTab}
          className="btn-framed px-4 py-2.5 text-xs bg-[var(--accent-mint)] text-[var(--ink-primary)]"
        >
          Tiếp: Xem ví dụ đời thật →
        </button>
      </div>
    </div>
  );
}
