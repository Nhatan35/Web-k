import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Compass,
  Crosshair,
  FileText,
  Folder,
  Layers,
  Play,
  Shield,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';
import type { ModuleMeta, ProgressState } from '../types';
import { exportStudyNotebookMarkdown, isLessonCompleted } from '../store/progress';

const FOLDER_COLORS = [
  '#f59e0b',
  '#22c55e',
  '#3b82f6',
  '#a855f7',
  '#ec4899',
  '#06b6d4',
  '#f97316',
  '#10b981',
  '#6366f1',
  '#ef4444',
  '#eab308',
  '#14b8a6',
];

type TrackFilter = 'all' | 'beginner' | 'backend' | 'architect';

const TRACKS: {
  id: TrackFilter;
  label: string;
  desc: string;
  modules: number[];
  icon: typeof Layers;
}[] = [
  {
    id: 'all',
    label: 'Toàn khóa (12 Module)',
    desc: 'Đi trọn lộ trình từ con số 0 đến kiến trúc 10 triệu người dùng.',
    modules: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    icon: Layers,
  },
  {
    id: 'beginner',
    label: 'Nền tảng từ số 0 (M0–M3)',
    desc: 'Dành cho người mới tinh: Terminal, Gói tin, DNS, HTTP/HTTPS, Trình duyệt & CORS.',
    modules: [0, 1, 2, 3],
    icon: Sparkles,
  },
  {
    id: 'backend',
    label: 'API, Realtime & Auth (M4–M7)',
    desc: 'REST/GraphQL/gRPC, WebSocket/SSE, JWT/OAuth2/Passkey, Load Balancer, CDN & Redis.',
    modules: [4, 5, 6, 7],
    icon: Zap,
  },
  {
    id: 'architect',
    label: 'Phân tán, Bảo mật & System Design (M8–M11)',
    desc: 'Kafka, Saga, Retry/Idempotency, Rate Limit, XSS/CSRF/SQLi và 4 Case Study lớn.',
    modules: [8, 9, 10, 11],
    icon: Shield,
  },
];

interface OverviewPageProps {
  modules: ModuleMeta[];
  progress: ProgressState;
  totalAvailable: number;
  completedCount: number;
  onSelectLesson: (slug: string) => void;
  onOpenRoute: (route: 'practice' | 'blueprints' | 'terminal' | 'cheatsheet' | 'glossary') => void;
}

export function OverviewPage({
  modules,
  progress,
  totalAvailable,
  completedCount,
  onSelectLesson,
  onOpenRoute,
}: OverviewPageProps) {
  const [track, setTrack] = useState<TrackFilter>('all');

  const allLessons = useMemo(() => modules.flatMap((m) => m.lessons), [modules]);

  const resumeLesson = useMemo(() => {
    if (progress.lastVisitedSlug) {
      const found = allLessons.find((l) => l.slug === progress.lastVisitedSlug);
      if (found) return found;
    }
    const firstIncomplete = allLessons.find((l) => !isLessonCompleted(progress.lessons[l.slug]));
    return firstIncomplete ?? allLessons[0];
  }, [allLessons, progress]);

  const wrongCount = useMemo(
    () =>
      Object.values(progress.lessons).reduce(
        (acc, lp) => acc + (lp.wrongQuestionIds?.length ?? 0),
        0
      ),
    [progress.lessons]
  );

  const solvedSpots = progress.solvedSpotIds?.length ?? 0;
  const doneTerminal = progress.completedTerminalTags?.length ?? 0;
  const pct = totalAvailable > 0 ? Math.round((completedCount / totalAvailable) * 100) : 0;

  const activeTrack = TRACKS.find((t) => t.id === track) ?? TRACKS[0];
  const visibleModules = modules.filter((m) => activeTrack.modules.includes(m.id));

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Hero Banner + Resume CTA */}
      <section className="card-framed p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 font-mono-ui text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--accent-mint-soft)] border border-[var(--accent-mint)] text-[var(--ink-primary)]">
              <BookOpen className="w-3.5 h-3.5" />
              Lộ trình thực chiến · 12 Module · 69 Bài · 27 Bộ mô phỏng
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ink-primary)]">
              Web Giao Tiếp Như Thế Nào — Từ con số 0 đến Kiến trúc 10 Triệu người dùng
            </h1>
            <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
              Học chậm, sâu từ bản chất (First Principles): mỗi bài đều đi qua <strong>Sơ đồ 3D từng bước nhỏ</strong> → <strong>Ví dụ đời thường 30s</strong> → <strong>Lý thuyết 4 lớp</strong> → <strong>Case thực tế Việt Nam</strong> → <strong>Thực hành Windows &amp; Simulator</strong> → <strong>Quiz &amp; Hội đồng phản biện Viva</strong>.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0">
            {resumeLesson && (
              <button
                type="button"
                onClick={() => onSelectLesson(resumeLesson.slug)}
                className="btn-framed px-4 py-2.5 text-xs bg-[var(--accent-mint)] text-[var(--ink-primary)] inline-flex items-center justify-center gap-2"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>
                  {completedCount > 0 || progress.lastVisitedSlug
                    ? `Học tiếp: Bài ${resumeLesson.code}`
                    : 'Bắt đầu ngay: Bài 0.1'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenRoute('blueprints')}
              className="btn-framed px-4 py-2 text-xs bg-[var(--bg-surface)] text-[var(--ink-primary)] inline-flex items-center justify-center gap-1.5"
            >
              <Compass className="w-3.5 h-3.5" />
              Xem Kiến trúc 100 → 10M users
            </button>
            <button
              type="button"
              onClick={() => {
                const md = exportStudyNotebookMarkdown(progress, modules);
                const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'so-tay-web-giao-tiep.md';
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="btn-framed px-4 py-2 text-xs bg-[var(--accent-lavender-soft)] text-[var(--ink-primary)] inline-flex items-center justify-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              Xuất Sổ tay Học tập (.md)
            </button>
          </div>
        </div>

        {/* Live Personal Stats Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="rounded-xl p-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1.5">
            <div className="text-[11px] font-mono-ui uppercase text-[var(--ink-muted)]">
              Tiến độ bài học
            </div>
            <div className="text-lg font-mono-ui font-bold text-[var(--ink-primary)]">
              {completedCount} / {totalAvailable}{' '}
              <span className="text-xs font-normal text-[var(--ink-secondary)]">({pct}%)</span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--bg-code)] overflow-hidden">
              <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenRoute('practice')}
            className="rounded-xl p-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-left transition cursor-pointer"
          >
            <div className="text-[11px] font-mono-ui uppercase text-[var(--ink-muted)] flex items-center gap-1">
              <Crosshair className="w-3 h-3" />
              Tìm điểm lỗi 3D
            </div>
            <div className="text-lg font-mono-ui font-bold text-[var(--ink-primary)] mt-1">
              {solvedSpots} / 12 ca
            </div>
            <div className="text-[11px] text-[var(--text-link)] mt-0.5">Vào luyện tập →</div>
          </button>

          <button
            type="button"
            onClick={() => onOpenRoute('terminal')}
            className="rounded-xl p-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-left transition cursor-pointer"
          >
            <div className="text-[11px] font-mono-ui uppercase text-[var(--ink-muted)] flex items-center gap-1">
              <Terminal className="w-3 h-3" />
              Lệnh đã thực hành
            </div>
            <div className="text-lg font-mono-ui font-bold text-[var(--ink-primary)] mt-1">
              {doneTerminal} lệnh
            </div>
            <div className="text-[11px] text-[var(--text-link)] mt-0.5">Mở phòng Lab →</div>
          </button>

          <button
            type="button"
            onClick={() => onOpenRoute('practice')}
            className="rounded-xl p-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-left transition cursor-pointer"
          >
            <div className="text-[11px] font-mono-ui uppercase text-[var(--ink-muted)]">
              Câu từng sai cần ôn
            </div>
            <div className="text-lg font-mono-ui font-bold text-[var(--ink-primary)] mt-1">
              {wrongCount} câu
            </div>
            <div className="text-[11px] text-[var(--ink-secondary)] mt-0.5">
              {wrongCount > 0 ? 'Bấm để ôn lại ngay →' : 'Rất tốt! Không tồn đọng'}
            </div>
          </button>
        </div>
      </section>

      {/* Study Track Filter */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap gap-2">
          {TRACKS.map((t) => {
            const Icon = t.icon;
            const active = track === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTrack(t.id)}
                className={`px-3 py-2 rounded-xl border-[1.5px] font-mono-ui text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition ${
                  active
                    ? 'bg-[var(--accent-mint)] border-[var(--border-strong)] text-[var(--ink-primary)] shadow-sm'
                    : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">{activeTrack.desc}</p>
      </div>

      {/* 12-Module Roadmap Grid */}
      <div className="grid md:grid-cols-2 gap-4">
        {visibleModules.map((mod) => {
          const doneInMod = mod.lessons.filter((l) =>
            isLessonCompleted(progress.lessons[l.slug])
          ).length;
          const modPct = mod.lessons.length > 0 ? Math.round((doneInMod / mod.lessons.length) * 100) : 0;
          const color = FOLDER_COLORS[mod.id % FOLDER_COLORS.length];

          return (
            <section
              key={mod.id}
              className="card-paper p-5 flex flex-col justify-between gap-3.5 hover:border-[var(--border-strong)] transition"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-8 h-8 rounded-lg border border-[var(--border-strong)] inline-flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${color}22` }}
                    >
                      <Folder className="w-4 h-4" style={{ color }} />
                    </span>
                    <div className="min-w-0">
                      <div className="font-mono-ui text-[11px] font-bold uppercase text-[var(--ink-muted)]">
                        Module {mod.code} · {mod.lessons.length} bài
                      </div>
                      <h2 className="text-base font-bold text-[var(--ink-primary)] truncate">
                        {mod.title}
                      </h2>
                    </div>
                  </div>
                  <span className="font-mono-ui text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] shrink-0">
                    {doneInMod}/{mod.lessons.length}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed">
                  {mod.description}
                </p>

                <div className="h-1.5 rounded-full bg-[var(--bg-code)] overflow-hidden">
                  <div
                    className="h-full transition-all"
                    style={{ width: `${modPct}%`, backgroundColor: color }}
                  />
                </div>

                {/* Lesson list */}
                <div className="space-y-1 pt-1">
                  {mod.lessons.map((l) => {
                    const done = isLessonCompleted(progress.lessons[l.slug]);
                    const visited = (progress.lessons[l.slug]?.maxStepReached ?? -1) >= 0;
                    return (
                      <button
                        key={l.slug}
                        type="button"
                        onClick={() => onSelectLesson(l.slug)}
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs bg-[var(--bg-surface)] hover:bg-[var(--accent-mint-soft)] border border-transparent hover:border-[var(--border-subtle)] transition cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {done ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[var(--text-success)]" />
                          ) : (
                            <Circle
                              className={`w-3.5 h-3.5 shrink-0 ${
                                visited ? 'text-amber-500' : 'text-[var(--ink-muted)]'
                              }`}
                            />
                          )}
                          <span className="font-mono-ui font-bold text-[11px] shrink-0">
                            {l.code}
                          </span>
                          <span className="truncate text-[var(--ink-primary)]">{l.title}</span>
                        </span>
                        <ArrowRight className="w-3 h-3 shrink-0 text-[var(--ink-muted)]" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
