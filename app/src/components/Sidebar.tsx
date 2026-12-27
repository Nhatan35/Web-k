import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  Folder,
  Lock,
  Circle,
  Search,
  Upload,
  X,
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

interface SidebarProps {
  modules: ModuleMeta[];
  activeSlug?: string;
  progress: ProgressState;
  onSelectLesson: (slug: string) => void;
  onImportProgress: (next: ProgressState) => void;
  totalAvailable: number;
  completedCount: number;
}

export function Sidebar({
  modules,
  activeSlug,
  progress,
  onSelectLesson,
  onImportProgress,
  totalAvailable,
  completedCount,
}: SidebarProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [filter, setFilter] = useState('');
  const [openModules, setOpenModules] = useState<Record<number, boolean>>({
    0: true,
    1: true,
    2: true,
  });

  // Auto-expand the module containing the currently active lesson and scroll it into view
  useEffect(() => {
    if (!activeSlug) return;
    const owner = modules.find((m) => m.lessons.some((l) => l.slug === activeSlug));
    if (owner) {
      setOpenModules((prev) => (prev[owner.id] ? prev : { ...prev, [owner.id]: true }));
    }
    const timer = setTimeout(() => {
      activeBtnRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, 60);
    return () => clearTimeout(timer);
  }, [activeSlug, modules]);

  const normalize = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();

  const filteredModules = useMemo(() => {
    const q = normalize(filter.trim());
    if (!q) return modules;
    return modules
      .map((m) => {
        const modMatch = normalize(`${m.code} ${m.title}`).includes(q);
        const matchedLessons = modMatch
          ? m.lessons
          : m.lessons.filter((l) => normalize(`${l.code} ${l.title} ${l.slug}`).includes(q));
        return { ...m, lessons: matchedLessons };
      })
      .filter((m) => m.lessons.length > 0);
  }, [modules, filter]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'web-comm-progress.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportMarkdown = () => {
    const md = exportStudyNotebookMarkdown(progress, modules);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'so-tay-web-giao-tiep.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as ProgressState;
      if (parsed && typeof parsed === 'object' && parsed.lessons) {
        onImportProgress({
          lessons: parsed.lessons,
          completedTerminalTags: Array.isArray(parsed.completedTerminalTags)
            ? parsed.completedTerminalTags
            : [],
          solvedSpotIds: Array.isArray(parsed.solvedSpotIds) ? parsed.solvedSpotIds : [],
          lastVisitedSlug: parsed.lastVisitedSlug,
          theme: parsed.theme === 'dark' ? 'dark' : 'light',
        });
      }
    } catch {
      // ignore malformed JSON
    } finally {
      e.target.value = '';
    }
  };

  const toggleModule = (id: number) => {
    setOpenModules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const pct = totalAvailable > 0 ? Math.round((completedCount / totalAvailable) * 100) : 0;

  return (
    <div className="flex flex-col h-full bg-[var(--bg-surface)] border-r border-[var(--border-subtle)]">
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        <div className="px-2 pb-1 text-[11px] font-mono-ui uppercase tracking-wider text-[var(--ink-muted)]">
          Lộ trình 12 Module · 69 bài
        </div>
        <div className="px-1 pb-1.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Lọc bài (DNS, CORS, JWT...)"
              className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--border-strong)]"
            />
            {filter && (
              <button
                type="button"
                onClick={() => setFilter('')}
                aria-label="Xóa bộ lọc"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
        {filteredModules.length === 0 && (
          <div className="px-3 py-6 text-center text-xs font-mono-ui text-[var(--ink-muted)]">
            Không có bài nào khớp &quot;{filter}&quot;
          </div>
        )}
        {filteredModules.map((mod) => {
          const isOpen = filter.trim().length > 0 || !!openModules[mod.id];
          const availLessons = mod.lessons.filter((l) => l.available);
          const doneInMod = availLessons.filter((l) =>
            isLessonCompleted(progress.lessons[l.slug])
          ).length;

          return (
            <div key={mod.id} className="rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => toggleModule(mod.id)}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 text-left rounded-lg hover:bg-[var(--bg-card)] transition cursor-pointer"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[var(--ink-muted)]" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[var(--ink-muted)]" />
                  )}
                  <Folder
                    className="w-3.5 h-3.5 shrink-0"
                    style={{
                      color: FOLDER_COLORS[mod.id % FOLDER_COLORS.length],
                      fill: FOLDER_COLORS[mod.id % FOLDER_COLORS.length],
                      fillOpacity: 0.25,
                    }}
                  />
                  <span className="font-mono-ui text-xs font-bold text-[var(--ink-muted)]">
                    {mod.code}
                  </span>
                  <span className="text-xs font-semibold text-[var(--ink-primary)] truncate">
                    {mod.title}
                  </span>
                </span>
                <span className="font-mono-ui text-[11px] text-[var(--ink-muted)] shrink-0">
                  {availLessons.length > 0 ? `${doneInMod}/${availLessons.length}` : `GĐ ${mod.phase}`}
                </span>
              </button>

              {isOpen && (
                <div className="pl-4 pr-1 pb-1.5 space-y-0.5">
                  {mod.lessons.map((lesson) => {
                    const isActive = lesson.slug === activeSlug;
                    const done = isLessonCompleted(progress.lessons[lesson.slug]);

                    if (!lesson.available) {
                      return (
                        <div
                          key={lesson.slug}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs text-[var(--ink-muted)] opacity-65"
                          title={`Sắp ra mắt ở Giai đoạn ${mod.phase}`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <Lock className="w-3 h-3 shrink-0" />
                            <span className="font-mono-ui text-[11px]">{lesson.code}</span>
                            <span className="truncate">{lesson.title}</span>
                          </span>
                        </div>
                      );
                    }

                    return (
                      <button
                        key={lesson.slug}
                        ref={isActive ? activeBtnRef : undefined}
                        type="button"
                        onClick={() => onSelectLesson(lesson.slug)}
                        className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-left text-xs transition cursor-pointer ${
                          isActive
                            ? 'bg-[var(--accent-mint)] font-semibold text-[var(--ink-primary)] border border-[var(--border-strong)]'
                            : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-card)] border border-transparent'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[var(--text-success)]" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 shrink-0 text-[var(--ink-muted)]" />
                        )}
                        <span className="font-mono-ui text-[11px] shrink-0">{lesson.code}</span>
                        <span className="truncate">{lesson.title}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Progress Card */}
      <div className="p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-2">
        <div className="flex items-center justify-between text-xs font-mono-ui">
          <span className="font-semibold text-[var(--ink-primary)]">Tiến độ đã học</span>
          <span className="text-[var(--ink-secondary)]">
            {completedCount} / {totalAvailable} ({pct}%)
          </span>
        </div>
        <div className="h-2 rounded-full bg-[var(--bg-code)] overflow-hidden border border-[var(--border-subtle)]">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={handleExport}
            className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[11px] font-mono-ui bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--ink-secondary)] cursor-pointer"
            title="Lưu tiến độ và ghi chú ra file JSON"
          >
            <Download className="w-3 h-3" />
            Sao lưu
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[11px] font-mono-ui bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--ink-secondary)] cursor-pointer"
            title="Khôi phục tiến độ từ file JSON"
          >
            <Upload className="w-3 h-3" />
            Khôi phục
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportFile}
          />
        </div>
        <button
          type="button"
          onClick={handleExportMarkdown}
          className="w-full inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded text-[11px] font-mono-ui bg-[var(--accent-lavender-soft)] border border-[var(--accent-lavender)] hover:brightness-95 text-[var(--ink-primary)] font-semibold cursor-pointer"
          title="Xuất toàn bộ ghi chú Feynman & bài làm Deliverable ra file Markdown (.md)"
        >
          <FileText className="w-3 h-3" />
          Xuất Sổ tay Học tập (.md)
        </button>
      </div>
    </div>
  );
}
