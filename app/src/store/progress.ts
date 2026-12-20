import type { LessonProgress, ProgressState } from '../types';

const STORAGE_KEY = 'web-comm-course-progress-v1';

export function createDefaultLessonProgress(): LessonProgress {
  return {
    maxStepReached: 0,
    diagramCompleted: false,
    wrongQuestionIds: [],
    feynmanNote: '',
  };
}

export function createDefaultState(): ProgressState {
  return {
    lessons: {},
    completedTerminalTags: [],
    solvedSpotIds: [],
    theme: 'light',
  };
}

export function loadProgress(): ProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      lessons: parsed.lessons ?? {},
      completedTerminalTags: parsed.completedTerminalTags ?? [],
      solvedSpotIds: parsed.solvedSpotIds ?? [],
      lastVisitedSlug: parsed.lastVisitedSlug,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return createDefaultState();
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function isLessonCompleted(lp?: LessonProgress): boolean {
  if (!lp) return false;
  if (!lp.diagramCompleted) return false;
  if (lp.quizTotal && lp.quizTotal > 0) {
    const score = lp.quizBestScore ?? 0;
    return score / lp.quizTotal >= 0.7;
  }
  return true;
}

export function recordStepVisit(
  state: ProgressState,
  slug: string,
  stepIndex: number,
  totalSteps: number
): ProgressState {
  const prev = state.lessons[slug] ?? createDefaultLessonProgress();
  const maxStepReached = Math.max(prev.maxStepReached, stepIndex);
  const diagramCompleted = prev.diagramCompleted || stepIndex >= totalSteps - 1;
  const nextLesson: LessonProgress = {
    ...prev,
    maxStepReached,
    diagramCompleted,
    completedAt:
      diagramCompleted && (!prev.quizTotal || (prev.quizBestScore ?? 0) / prev.quizTotal >= 0.7)
        ? prev.completedAt ?? new Date().toISOString()
        : prev.completedAt,
  };
  return {
    ...state,
    lastVisitedSlug: slug,
    lessons: {
      ...state.lessons,
      [slug]: nextLesson,
    },
  };
}

export function recordQuizResult(
  state: ProgressState,
  slug: string,
  score: number,
  total: number,
  wrongQuestionIds: string[]
): ProgressState {
  const prev = state.lessons[slug] ?? createDefaultLessonProgress();
  const bestScore = Math.max(prev.quizBestScore ?? 0, score);
  const passed = total > 0 && bestScore / total >= 0.7;
  const nextLesson: LessonProgress = {
    ...prev,
    quizBestScore: bestScore,
    quizTotal: total,
    wrongQuestionIds,
    completedAt:
      prev.diagramCompleted && passed
        ? prev.completedAt ?? new Date().toISOString()
        : prev.completedAt,
  };
  return {
    ...state,
    lessons: {
      ...state.lessons,
      [slug]: nextLesson,
    },
  };
}

export function saveFeynmanNote(
  state: ProgressState,
  slug: string,
  note: string
): ProgressState {
  const prev = state.lessons[slug] ?? createDefaultLessonProgress();
  return {
    ...state,
    lessons: {
      ...state.lessons,
      [slug]: {
        ...prev,
        feynmanNote: note,
      },
    },
  };
}

export function saveDeliverableNote(
  state: ProgressState,
  slug: string,
  note: string
): ProgressState {
  const prev = state.lessons[slug] ?? createDefaultLessonProgress();
  return {
    ...state,
    lessons: {
      ...state.lessons,
      [slug]: {
        ...prev,
        deliverableNote: note,
      },
    },
  };
}

export function clearWrongQuestion(
  state: ProgressState,
  slug: string,
  questionId: string
): ProgressState {
  const prev = state.lessons[slug];
  if (!prev) return state;
  return {
    ...state,
    lessons: {
      ...state.lessons,
      [slug]: {
        ...prev,
        wrongQuestionIds: prev.wrongQuestionIds.filter((id) => id !== questionId),
      },
    },
  };
}

export function markTerminalTagDone(state: ProgressState, tag: string): ProgressState {
  const prev = state.completedTerminalTags ?? [];
  if (!tag || prev.includes(tag)) return state;
  return { ...state, completedTerminalTags: [...prev, tag] };
}

export function markSpotSolved(state: ProgressState, spotId: string): ProgressState {
  const prev = state.solvedSpotIds ?? [];
  if (!spotId || prev.includes(spotId)) return state;
  return { ...state, solvedSpotIds: [...prev, spotId] };
}
