import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Clock,
  Compass,
  Crosshair,
  FileSpreadsheet,
  Globe,
  GraduationCap,
  HelpCircle,
  Layers,
  Map as MapIcon,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import type { Lesson } from './types';
import { MODULES } from './content/modules';
import { AVAILABLE_SLUGS, isAvailableSlug, loadLesson } from './content/lessons/loader';
import {
  clearWrongQuestion,
  isLessonCompleted,
  loadProgress,
  markSpotSolved,
  markTerminalTagDone,
  recordQuizResult,
  recordStepVisit,
  saveDeliverableNote,
  saveFeynmanNote,
  saveProgress,
  toggleLabStepChecked,
} from './store/progress';
import { useKeyboard } from './hooks/useKeyboard';
import { Sidebar } from './components/Sidebar';
import { DiagramCanvas } from './diagram/DiagramCanvas';
import { MetricCards } from './components/MetricCards';
import { StepTimeline } from './components/StepTimeline';
import { StepPanel } from './components/StepPanel';
import { TheoryView } from './components/TheoryView';
import { RealWorldView } from './components/RealWorldView';
import { LabView } from './components/LabView';
import { QuizEngine } from './quiz/QuizEngine';
import { MentorView } from './components/MentorView';
import { GlossaryPage } from './components/GlossaryPage';
import { CheatsheetPage } from './components/CheatsheetPage';
import { PracticePage } from './components/PracticePage';
import { CommandPalette } from './components/CommandPalette';
import { TerminalPage } from './components/TerminalPage';
import { BlueprintsPage } from './components/BlueprintsPage';
import { RichText } from './components/RichText';
import { PracticalGoalCard } from './components/PracticalGoalCard';
import { OverviewPage } from './components/OverviewPage';

type LessonTab = 'visual' | 'theory' | 'realworld' | 'lab' | 'quiz' | 'mentor';
type TopRoute = 'overview' | 'learn' | 'practice' | 'blueprints' | 'terminal' | 'glossary' | 'cheatsheet';

const TAB_ITEMS: { id: LessonTab; label: string; icon: typeof Layers }[] = [
  { id: 'visual', label: '① Hiểu bằng hình', icon: Layers },
  { id: 'theory', label: '② Lý thuyết 4 lớp', icon: BookOpen },
  { id: 'realworld', label: '③ Đời thật', icon: Globe },
  { id: 'lab', label: '④ Thực hành', icon: Wrench },
  { id: 'quiz', label: '⑤ Kiểm tra', icon: HelpCircle },
  { id: 'mentor', label: '⑥ Mentor & Phản biện', icon: GraduationCap },
];

const LEVEL_BADGE = {
  beginner: { label: 'Cơ bản', bg: 'var(--accent-mint-soft)' },
  intermediate: { label: 'Trung cấp', bg: 'var(--accent-peach-soft)' },
  advanced: { label: 'Nâng cao', bg: 'var(--accent-rose-soft)' },
};

function parseHash(): { route: TopRoute; slug: string; step: number; glossaryQuery?: string } {
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (!raw || raw.startsWith('roadmap') || raw.startsWith('overview')) {
    return { route: 'overview', slug: AVAILABLE_SLUGS[0], step: 0 };
  }
  if (raw.startsWith('glossary')) {
    const q = raw.includes('?q=') ? decodeURIComponent(raw.split('?q=')[1] ?? '') : '';
    return { route: 'glossary', slug: AVAILABLE_SLUGS[0], step: 0, glossaryQuery: q };
  }
  if (raw.startsWith('cheatsheet')) {
    return { route: 'cheatsheet', slug: AVAILABLE_SLUGS[0], step: 0 };
  }
  if (raw.startsWith('practice')) {
    return { route: 'practice', slug: AVAILABLE_SLUGS[0], step: 0 };
  }
  if (raw.startsWith('blueprints')) {
    return { route: 'blueprints', slug: AVAILABLE_SLUGS[0], step: 0 };
  }
  if (raw.startsWith('terminal')) {
    return { route: 'terminal', slug: AVAILABLE_SLUGS[0], step: 0 };
  }
  const [slugPart, stepPart] = raw.split('/');
  const validSlug = slugPart && isAvailableSlug(slugPart) ? slugPart : AVAILABLE_SLUGS[0];
  const parsedStep = Number(stepPart) ? Math.max(0, Number(stepPart) - 1) : 0;
  return { route: 'learn', slug: validSlug, step: parsedStep };
}

export function App() {
  const [progress, setProgress] = useState(() => loadProgress());
  const initial = useMemo(() => parseHash(), []);
  const [route, setRoute] = useState<TopRoute>(initial.route);
  const [activeSlug, setActiveSlug] = useState<string>(initial.slug);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [stepIndex, setStepIndex] = useState<number>(initial.step);
  const [activeTab, setActiveTab] = useState<LessonTab>('visual');
  const [glossaryQuery, setGlossaryQuery] = useState<string>(initial.glossaryQuery ?? '');
  const [isPaused, setIsPaused] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [speed, setSpeed] = useState<number>(1);
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

  // Lazy-load the active lesson chunk
  useEffect(() => {
    let cancelled = false;
    loadLesson(activeSlug).then((loaded) => {
      if (cancelled) return;
      setLesson(loaded);
      setStepIndex((prev) => Math.min(prev, loaded.steps.length - 1));
    });
    return () => {
      cancelled = true;
    };
  }, [activeSlug]);

  // Apply theme to <html> and save progress
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', progress.theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', progress.theme === 'dark' ? '#0b0c11' : '#f4ebe0');
    }
    saveProgress(progress);
  }, [progress]);

  // Sync URL hash & dynamic document.title for crisp browser tabs/bookmarks
  useEffect(() => {
    const base = 'Web Giao Tiếp';
    if (route === 'overview') {
      window.history.replaceState(null, '', '#/roadmap');
      document.title = `Lộ trình 12 Module (69 bài) — ${base}`;
    } else if (route === 'glossary') {
      const q = glossaryQuery ? `?q=${encodeURIComponent(glossaryQuery)}` : '';
      window.history.replaceState(null, '', `#/glossary${q}`);
      document.title = `Từ điển thuật ngữ — ${base}`;
    } else if (route === 'cheatsheet') {
      window.history.replaceState(null, '', '#/cheatsheets');
      document.title = `Cheatsheet tổng hợp — ${base}`;
    } else if (route === 'practice') {
      window.history.replaceState(null, '', '#/practice');
      document.title = `Luyện tập thực chiến — ${base}`;
    } else if (route === 'blueprints') {
      window.history.replaceState(null, '', '#/blueprints');
      document.title = `Kiến trúc 100 → 10M users — ${base}`;
    } else if (route === 'terminal') {
      window.history.replaceState(null, '', '#/terminal');
      document.title = `Phòng Lab Terminal — ${base}`;
    } else {
      window.history.replaceState(null, '', `#/${activeSlug}/${stepIndex + 1}`);
      document.title = lesson
        ? `${lesson.code} ${lesson.title} — ${base}`
        : `Bài học — ${base}`;
    }
  }, [route, activeSlug, stepIndex, glossaryQuery, lesson]);

  // Listen to manual hash changes / browser back-forward
  useEffect(() => {
    const onHashChange = () => {
      const next = parseHash();
      setRoute(next.route);
      if (next.route === 'glossary') {
        setGlossaryQuery(next.glossaryQuery ?? '');
      } else if (next.route === 'learn') {
        setActiveSlug((prev) => {
          if (prev !== next.slug) setActiveTab('visual');
          return next.slug;
        });
        setStepIndex(next.step);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Record step visit
  useEffect(() => {
    if (route !== 'learn' || !lesson || lesson.slug !== activeSlug) return;
    setProgress((prev) => recordStepVisit(prev, lesson.slug, stepIndex, lesson.steps.length));
  }, [route, lesson, activeSlug, stepIndex]);

  const handleSelectLesson = useCallback((slug: string) => {
    setRoute('learn');
    setActiveSlug(slug);
    setStepIndex(0);
    setActiveTab('visual');
    setIsPaused(false);
    setReplayKey((k) => k + 1);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const totalSteps = lesson?.steps.length ?? 1;

  const handlePrevStep = useCallback(() => {
    setStepIndex((i) => Math.max(0, i - 1));
    setIsPaused(false);
    setAutoAdvance(false);
  }, []);

  const handleNextStep = useCallback(() => {
    setStepIndex((i) => Math.min(totalSteps - 1, i + 1));
    setIsPaused(false);
  }, [totalSteps]);

  // Auto-advance walkthrough timer when Auto-play steps is toggled on
  useEffect(() => {
    if (!autoAdvance || isPaused || route !== 'learn' || activeTab !== 'visual' || !lesson) {
      return;
    }
    if (stepIndex >= lesson.steps.length - 1) {
      setAutoAdvance(false);
      return;
    }
    const pktCount = Math.max(1, lesson.steps[stepIndex]?.packets.length ?? 1);
    const delayMs = Math.round(((pktCount * 1900 + 1800) / speed));
    const timer = window.setTimeout(() => {
      setStepIndex((i) => Math.min(lesson.steps.length - 1, i + 1));
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [autoAdvance, isPaused, route, activeTab, lesson, stepIndex, speed]);

  const handleReplay = useCallback(() => {
    setIsPaused(false);
    setReplayKey((k) => k + 1);
  }, []);

  const handleTogglePause = useCallback(() => {
    setIsPaused((p) => !p);
  }, []);

  useKeyboard({
    enabled: route === 'learn' && activeTab === 'visual' && lesson !== null && !searchOpen,
    onPrev: handlePrevStep,
    onNext: handleNextStep,
    onReplay: handleReplay,
    onTogglePause: handleTogglePause,
  });

  const completedCount = useMemo(
    () => AVAILABLE_SLUGS.filter((slug) => isLessonCompleted(progress.lessons[slug])).length,
    [progress.lessons]
  );

  const currentLessonIdx = AVAILABLE_SLUGS.findIndex((s) => s === activeSlug);
  const prevSlug = currentLessonIdx > 0 ? AVAILABLE_SLUGS[currentLessonIdx - 1] : undefined;
  const nextSlug =
    currentLessonIdx >= 0 && currentLessonIdx + 1 < AVAILABLE_SLUGS.length
      ? AVAILABLE_SLUGS[currentLessonIdx + 1]
      : undefined;
  const prevLessonMeta = useMemo(
    () => (prevSlug ? MODULES.flatMap((m) => m.lessons).find((l) => l.slug === prevSlug) : undefined),
    [prevSlug]
  );
  const nextLessonMeta = useMemo(
    () => (nextSlug ? MODULES.flatMap((m) => m.lessons).find((l) => l.slug === nextSlug) : undefined),
    [nextSlug]
  );
  const currentModule = lesson ? MODULES.find((m) => m.id === lesson.module) : undefined;
  const currentStep = lesson ? lesson.steps[stepIndex] ?? lesson.steps[0] : null;
  const lessonProgress = lesson ? progress.lessons[lesson.slug] : undefined;

  const openGlossaryTerm = (term: string) => {
    setGlossaryQuery(term);
    setRoute('glossary');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--ink-primary)]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 h-14 px-2.5 sm:px-5 flex items-center justify-between gap-2 bg-[var(--bg-surface)] border-b-[1.5px] border-[var(--border-strong)]">
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] cursor-pointer shrink-0"
            aria-label={mobileMenuOpen ? 'Đóng menu bài học' : 'Mở menu bài học'}
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setSidebarHidden((v) => !v)}
            className="hidden lg:inline-flex p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] text-[var(--ink-secondary)] cursor-pointer shrink-0"
            title={sidebarHidden ? 'Hiện thanh lộ trình bên trái' : 'Ẩn thanh bên (Chế độ tập trung)'}
            aria-label="Ẩn hoặc hiện thanh bên"
          >
            {sidebarHidden ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setRoute('overview')}
            className="flex items-center gap-2 text-left cursor-pointer shrink-0"
            aria-label="Trang chủ Lộ trình Web Giao Tiếp"
          >
            <span className="w-7 h-7 rounded-lg bg-[var(--accent-mint)] border-[1.5px] border-[var(--border-strong)] font-mono-ui text-xs font-bold inline-flex items-center justify-center shrink-0">
              W
            </span>
            <span className="hidden sm:inline font-mono-ui text-sm font-bold whitespace-nowrap">
              Web Giao Tiếp
            </span>
          </button>
        </div>

        <nav className="flex items-center gap-1 sm:gap-1.5 min-w-0 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setRoute('overview')}
            aria-label="Lộ trình 12 Module"
            className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-mono-ui font-semibold border transition inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
              route === 'overview'
                ? 'bg-[var(--accent-blue)] border-[var(--border-strong)]'
                : 'bg-transparent border-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-card)]'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Lộ trình</span>
          </button>
          <button
            type="button"
            onClick={() => setRoute('learn')}
            aria-label="Bài học"
            className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs font-mono-ui font-semibold border transition inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              route === 'learn'
                ? 'bg-[var(--accent-mint)] border-[var(--border-strong)]'
                : 'bg-transparent border-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-card)]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 sm:hidden" />
            <span className="hidden sm:inline">Bài học</span>
          </button>
          <button
            type="button"
            onClick={() => setRoute('practice')}
            aria-label="Luyện tập"
            className={`p-1.5 sm:px-3 sm:py-1.5 rounded-lg text-xs font-mono-ui font-semibold border transition inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
              route === 'practice'
                ? 'bg-[var(--accent-rose)] border-[var(--border-strong)]'
                : 'bg-transparent border-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-card)]'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Luyện tập</span>
          </button>
          <button
            type="button"
            onClick={() => setRoute('blueprints')}
            aria-label="Kiến trúc mở rộng"
            className={`p-1.5 sm:px-3 sm:py-1.5 rounded-lg text-xs font-mono-ui font-semibold border transition inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
              route === 'blueprints'
                ? 'bg-[var(--accent-mint)] border-[var(--border-strong)]'
                : 'bg-transparent border-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-card)]'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Kiến trúc</span>
          </button>
          <button
            type="button"
            onClick={() => setRoute('terminal')}
            aria-label="Terminal thực hành"
            className={`p-1.5 sm:px-3 sm:py-1.5 rounded-lg text-xs font-mono-ui font-semibold border transition inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
              route === 'terminal'
                ? 'bg-[var(--accent-blue)] border-[var(--border-strong)]'
                : 'bg-transparent border-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-card)]'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Terminal</span>
          </button>
          <button
            type="button"
            onClick={() => setRoute('cheatsheet')}
            aria-label="Cheatsheet tổng hợp"
            className={`p-1.5 sm:px-3 sm:py-1.5 rounded-lg text-xs font-mono-ui font-semibold border transition inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
              route === 'cheatsheet'
                ? 'bg-[var(--accent-peach)] border-[var(--border-strong)]'
                : 'bg-transparent border-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-card)]'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Cheatsheet</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setGlossaryQuery('');
              setRoute('glossary');
            }}
            aria-label="Từ điển thuật ngữ"
            className={`p-1.5 sm:px-3 sm:py-1.5 rounded-lg text-xs font-mono-ui font-semibold border transition inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
              route === 'glossary'
                ? 'bg-[var(--accent-lavender)] border-[var(--border-strong)]'
                : 'bg-transparent border-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-card)]'
            }`}
          >
            <BookMarked className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Thuật ngữ</span>
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Mở tìm kiếm nhanh"
            className="md:hidden p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-primary)] cursor-pointer shrink-0"
            title="Tìm nhanh bài học & thuật ngữ"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Mở tìm kiếm nhanh (Ctrl K)"
            className="hidden md:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] text-xs font-mono-ui text-[var(--ink-muted)] cursor-pointer transition"
            title="Tìm nhanh bài học & thuật ngữ (Ctrl + K)"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Tìm...</span>
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[10px] text-[var(--ink-secondary)]">
              Ctrl K
            </kbd>
          </button>
          <button
            type="button"
            onClick={() =>
              setProgress((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }))
            }
            className="p-1.5 sm:p-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] hover:brightness-95 cursor-pointer shrink-0"
            title={progress.theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            aria-label="Đổi giao diện sáng tối"
          >
            {progress.theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            ) : (
              <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            )}
          </button>
        </nav>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Desktop Sidebar (collapsible via Zen Focus Mode button) */}
        {!sidebarHidden && (
          <div className="no-print hidden lg:block w-72 shrink-0 sticky top-14 h-[calc(100vh-3.5rem)]">
            <Sidebar
              modules={MODULES}
              activeSlug={route === 'learn' ? activeSlug : undefined}
              progress={progress}
              onSelectLesson={handleSelectLesson}
              onImportProgress={(next) => setProgress(next)}
              totalAvailable={AVAILABLE_SLUGS.length}
              completedCount={completedCount}
            />
          </div>
        )}

        {/* Mobile Drawer Sidebar */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 top-14 z-40 flex">
            <div className="w-72 max-w-[85vw] h-full shadow-xl">
              <Sidebar
                modules={MODULES}
                activeSlug={route === 'learn' ? activeSlug : undefined}
                progress={progress}
                onSelectLesson={handleSelectLesson}
                onImportProgress={(next) => setProgress(next)}
                totalAvailable={AVAILABLE_SLUGS.length}
                completedCount={completedCount}
              />
            </div>
            <div
              className="flex-1 bg-black/40"
              onClick={() => setMobileMenuOpen(false)}
            />
          </div>
        )}

        {/* Content Area */}
        <main className="flex-1 min-w-0">
          {route === 'overview' ? (
            <OverviewPage
              modules={MODULES}
              progress={progress}
              totalAvailable={AVAILABLE_SLUGS.length}
              completedCount={completedCount}
              onSelectLesson={handleSelectLesson}
              onOpenRoute={(r) => {
                if (r === 'glossary') setGlossaryQuery('');
                setRoute(r);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          ) : route === 'glossary' ? (
            <GlossaryPage
              initialQuery={glossaryQuery}
              onOpenLesson={handleSelectLesson}
            />
          ) : route === 'cheatsheet' ? (
            <CheatsheetPage onOpenLesson={handleSelectLesson} />
          ) : route === 'practice' ? (
            <PracticePage
              progress={progress}
              onClearWrongQuestion={(slug, qid) =>
                setProgress((p) => clearWrongQuestion(p, slug, qid))
              }
              onSolveSpot={(spotId) => setProgress((p) => markSpotSolved(p, spotId))}
              onOpenLesson={handleSelectLesson}
            />
          ) : route === 'blueprints' ? (
            <BlueprintsPage onOpenLesson={handleSelectLesson} />
          ) : route === 'terminal' ? (
            <TerminalPage
              persistedTags={progress.completedTerminalTags ?? []}
              onCompleteTag={(tag) => setProgress((p) => markTerminalTagDone(p, tag))}
            />
          ) : !lesson || !currentStep ? (
            <div className="p-10 text-center font-mono-ui text-sm text-[var(--ink-muted)]">
              Đang tải bài học...
            </div>
          ) : (
            <div className="p-3.5 sm:p-5 space-y-3.5 max-w-[1440px] mx-auto">
              {/* Lesson Header */}
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-ui text-[var(--ink-muted)]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span>
                      {currentModule?.code}. {currentModule?.title}
                    </span>
                    <span>/</span>
                    <span>Bài {lesson.code}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px]">
                      <Clock className="w-3 h-3" />
                      {lesson.minutes} phút
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-full border border-[var(--border-subtle)] font-semibold text-[11px] text-[var(--ink-primary)]"
                      style={{ backgroundColor: LEVEL_BADGE[lesson.level].bg }}
                    >
                      {LEVEL_BADGE[lesson.level].label}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px]">
                      {lesson.steps.length} bước
                    </span>
                  </div>
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
                    {lesson.title}
                  </h1>
                  <p className="mt-0.5 text-xs sm:text-sm text-[var(--ink-secondary)]">
                    <RichText text={lesson.subtitle} interactive={false} />
                  </p>
                </div>
              </div>

              {/* Practical Goal & Real-World Applications (ultra-compact 1-row on Tab ① so 3D diagram sits above the fold; expanded on Tab ②/③) */}
              <PracticalGoalCard
                key={`goal-${lesson.slug}`}
                lesson={lesson}
                compactBar={activeTab === 'visual'}
                defaultExpanded={activeTab === 'theory' || activeTab === 'realworld'}
                onNavigateGlossary={openGlossaryTerm}
              />

              {/* 6-Part Lesson Tabs */}
              <div role="tablist" aria-label="Các phần của bài học" className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 border-b border-[var(--border-subtle)]">
                {TAB_ITEMS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-t-lg text-xs font-mono-ui font-semibold border-t-[1.5px] border-x-[1.5px] transition cursor-pointer ${
                        active
                          ? 'bg-[var(--bg-card)] border-[var(--border-strong)] text-[var(--ink-primary)] -mb-px'
                          : 'bg-transparent border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Tab Content */}
              {activeTab === 'visual' && (
                <div className="grid xl:grid-cols-[1fr_360px] gap-5 items-start">
                  {/* Center Stage */}
                  <div className="space-y-3 min-w-0">
                    {/* Metrics + Playback Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex-1 min-w-[220px]">
                        <MetricCards metrics={currentStep.metrics} />
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <div className="inline-flex rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)] overflow-hidden text-[11px] font-mono-ui">
                          {[0.5, 1, 1.5].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setSpeed(s)}
                              className={`px-2 py-1.5 cursor-pointer transition ${
                                speed === s
                                  ? 'bg-[var(--accent-mint)] font-bold text-[var(--ink-primary)]'
                                  : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)]'
                              }`}
                              title={`Tốc độ mô phỏng ${s}×`}
                            >
                              {s}×
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={handleReplay}
                          className="btn-framed px-2.5 py-1.5 text-xs bg-[var(--bg-card)] inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Phát lại
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsPaused(false);
                            setAutoAdvance((v) => !v);
                          }}
                          className={`btn-framed px-2.5 py-1.5 text-xs inline-flex items-center gap-1 ${
                            autoAdvance
                              ? 'bg-[var(--accent-lavender)] text-[var(--ink-primary)]'
                              : 'bg-[var(--bg-card)] text-[var(--ink-primary)]'
                          }`}
                          title="Tự động chuyển sang bước tiếp theo sau mỗi lượt gói tin"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          {autoAdvance ? 'Đang tự chạy' : 'Tự chạy'}
                        </button>
                        <button
                          type="button"
                          onClick={handleTogglePause}
                          className="btn-framed px-2.5 py-1.5 text-xs bg-[var(--bg-card)] inline-flex items-center gap-1"
                        >
                          {isPaused ? (
                            <>
                              <Play className="w-3.5 h-3.5" />
                              Chạy tiếp
                            </>
                          ) : (
                            <>
                              <Pause className="w-3.5 h-3.5" />
                              Tạm dừng
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Animated 3D Isometric Diagram */}
                    <DiagramCanvas
                      nodes={lesson.nodes}
                      edges={lesson.edges}
                      visibleNodes={currentStep.visibleNodes}
                      highlight={currentStep.highlight}
                      packets={currentStep.packets}
                      isPaused={isPaused}
                      replayKey={replayKey}
                      speed={speed}
                    />

                    {/* Bottom Timeline */}
                    <StepTimeline
                      steps={lesson.steps}
                      currentIndex={stepIndex}
                      maxReached={lessonProgress?.maxStepReached ?? 0}
                      onSelect={(idx) => {
                        setStepIndex(idx);
                        setIsPaused(false);
                      }}
                    />
                  </div>

                  {/* Right Narrative Column */}
                  <StepPanel
                    step={currentStep}
                    stepIndex={stepIndex}
                    totalSteps={lesson.steps.length}
                    nextStepTitle={lesson.steps[stepIndex + 1]?.shortTitle}
                    outcomes={lesson.outcomes}
                    diagramCompleted={lessonProgress?.diagramCompleted ?? false}
                    onPrev={handlePrevStep}
                    onNext={handleNextStep}
                    onGoToTheory={() => {
                      setActiveTab('theory');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onNavigateGlossary={openGlossaryTerm}
                  />
                </div>
              )}

              {activeTab === 'theory' && (
                <TheoryView
                  lesson={lesson}
                  onNavigateGlossary={openGlossaryTerm}
                  onNextTab={() => {
                    setActiveTab('realworld');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}

              {activeTab === 'realworld' && (
                <RealWorldView
                  lesson={lesson}
                  onNavigateGlossary={openGlossaryTerm}
                  onNextTab={() => {
                    setActiveTab('lab');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}

              {activeTab === 'lab' && (
                <LabView
                  key={lesson.slug}
                  lesson={lesson}
                  persistedTerminalTags={progress.completedTerminalTags ?? []}
                  persistedCheckedSteps={lessonProgress?.labCheckedSteps ?? []}
                  onToggleStepChecked={(idx) =>
                    setProgress((p) => toggleLabStepChecked(p, lesson.slug, idx))
                  }
                  onCompleteTerminalTag={(tag) => setProgress((p) => markTerminalTagDone(p, tag))}
                  onNavigateGlossary={openGlossaryTerm}
                  onNextTab={() => {
                    setActiveTab('quiz');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}

              {activeTab === 'quiz' && (
                <QuizEngine
                  key={lesson.slug}
                  lesson={lesson}
                  lessonProgress={lessonProgress}
                  onSubmitScore={(score, total, wrongIds) =>
                    setProgress((p) => recordQuizResult(p, lesson.slug, score, total, wrongIds))
                  }
                  onSaveFeynman={(note) =>
                    setProgress((p) => saveFeynmanNote(p, lesson.slug, note))
                  }
                  onNextLesson={
                    nextSlug ? () => handleSelectLesson(nextSlug) : undefined
                  }
                  onGoToVisual={() => {
                    setActiveTab('visual');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onNavigateGlossary={openGlossaryTerm}
                />
              )}

              {activeTab === 'mentor' && (
                <MentorView
                  key={lesson.slug}
                  lesson={lesson}
                  lessonProgress={lessonProgress}
                  onSaveDeliverable={(note) =>
                    setProgress((p) => saveDeliverableNote(p, lesson.slug, note))
                  }
                  onNavigateGlossary={openGlossaryTerm}
                />
              )}

              {/* Bottom Lesson Prev / Next Navigation Footer */}
              <div className="pt-4 mt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                {prevSlug && prevLessonMeta ? (
                  <button
                    type="button"
                    onClick={() => handleSelectLesson(prevSlug)}
                    className="btn-framed px-3.5 py-2 text-xs bg-[var(--bg-card)] text-[var(--ink-primary)] text-left"
                  >
                    ← Bài {prevLessonMeta.code}: {prevLessonMeta.title}
                  </button>
                ) : (
                  <span />
                )}
                {nextSlug && nextLessonMeta ? (
                  <button
                    type="button"
                    onClick={() => handleSelectLesson(nextSlug)}
                    className="btn-framed px-3.5 py-2 text-xs bg-[var(--accent-mint)] text-[var(--ink-primary)] text-right"
                  >
                    Bài {nextLessonMeta.code}: {nextLessonMeta.title} →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setRoute('blueprints');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="btn-framed px-3.5 py-2 text-xs bg-[var(--accent-lavender)] text-[var(--ink-primary)]"
                  >
                    Xem Kiến trúc 10M users &amp; 4 Dự án Cuối khóa →
                  </button>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectLesson={handleSelectLesson}
        onOpenGlossary={openGlossaryTerm}
        onOpenRoute={(r) => {
          if (r === 'glossary') setGlossaryQuery('');
          setRoute(r);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
export default App;
