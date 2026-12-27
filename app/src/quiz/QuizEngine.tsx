import { useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  MessageSquareText,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { Lesson, LessonProgress } from '../types';
import { RichText } from '../components/RichText';

interface QuizEngineProps {
  lesson: Lesson;
  lessonProgress?: LessonProgress;
  onSubmitScore: (score: number, total: number, wrongIds: string[]) => void;
  onSaveFeynman: (note: string) => void;
  onNextLesson?: () => void;
  onGoToVisual?: () => void;
  onNavigateGlossary: (term: string) => void;
}

/**
 * Deterministically permutes option display order per question ID so correct
 * answers distribute evenly across A / B / C / D while preserving original
 * option indices for grading & spaced repetition.
 */
export function getShuffledOptionOrder(questionId: string, count: number): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  let hash = 2166136261;
  for (let i = 0; i < questionId.length; i++) {
    hash ^= questionId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let seed = hash >>> 0;
  for (let i = count - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export function gradeQuiz(
  questions: Lesson['quiz'],
  answers: Record<string, number>
): { score: number; total: number; wrongIds: string[]; passed: boolean } {
  let score = 0;
  const wrongIds: string[] = [];
  for (const q of questions) {
    if (answers[q.id] === q.correctIndex) {
      score += 1;
    } else {
      wrongIds.push(q.id);
    }
  }
  const total = questions.length;
  return { score, total, wrongIds, passed: total > 0 && score / total >= 0.7 };
}

export function QuizEngine({
  lesson,
  lessonProgress,
  onSubmitScore,
  onSaveFeynman,
  onNextLesson,
  onGoToVisual,
  onNavigateGlossary,
}: QuizEngineProps) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [openInterview, setOpenInterview] = useState<Record<number, boolean>>({});
  const [note, setNote] = useState(lessonProgress?.feynmanNote ?? '');

  const allAnswered = lesson.quiz.every((q) => answers[q.id] !== undefined);
  const result = submitted ? gradeQuiz(lesson.quiz, answers) : null;

  const handleSubmit = () => {
    const res = gradeQuiz(lesson.quiz, answers);
    setSubmitted(true);
    onSubmitScore(res.score, res.total, res.wrongIds);
  };

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
  };

  const handleRetryWrongOnly = () => {
    if (!result) return;
    const wrongSet = new Set(result.wrongIds);
    const kept: Record<string, number> = {};
    for (const [k, v] of Object.entries(answers)) {
      if (!wrongSet.has(k)) kept[k] = v;
    }
    setAnswers(kept);
    setSubmitted(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="card-paper p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            <HelpCircle className="w-4 h-4" />
            Kiểm tra & Xử lý sự cố ({lesson.quiz.length} câu)
          </div>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Đạt từ <strong>70%</strong> trở lên để hoàn thành bài học này.
          </p>
        </div>
        {lessonProgress?.quizBestScore !== undefined && lessonProgress.quizTotal && (
          <div className="font-mono-ui text-xs px-3 py-1.5 rounded-lg bg-[var(--accent-mint-soft)] border border-[var(--accent-mint)]">
            Điểm cao nhất: <strong>{lessonProgress.quizBestScore}/{lessonProgress.quizTotal}</strong>
          </div>
        )}
      </div>

      {/* Questions */}
      <div className="space-y-4">
        {lesson.quiz.map((q, qIdx) => {
          const chosen = answers[q.id];
          const isCorrect = submitted && chosen === q.correctIndex;
          const isWrong = submitted && chosen !== q.correctIndex;

          return (
            <div key={q.id} className="card-paper p-5 space-y-3">
              <div className="flex items-center gap-2">
                <span className="font-mono-ui text-xs font-bold px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                  Câu {qIdx + 1}
                </span>
                {q.kind === 'incident' && (
                  <span className="inline-flex items-center gap-1 font-mono-ui text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--accent-rose-soft)] border border-[var(--accent-rose)] text-[var(--text-danger)]">
                    <AlertOctagon className="w-3 h-3" />
                    TÌNH HUỐNG SỰ CỐ
                  </span>
                )}
              </div>

              {q.context && (
                <div className="rounded-lg p-3 bg-[var(--bg-code)] border border-[var(--border-subtle)] text-xs sm:text-sm leading-relaxed text-[var(--ink-primary)] whitespace-pre-wrap">
                  <RichText text={q.context} onNavigateGlossary={onNavigateGlossary} />
                </div>
              )}

              <div className="text-sm sm:text-[15px] font-semibold text-[var(--ink-primary)]">
                <RichText text={q.prompt} onNavigateGlossary={onNavigateGlossary} />
              </div>

              <div className="space-y-2">
                {getShuffledOptionOrder(q.id, q.options.length).map((origIdx, displayIdx) => {
                  const opt = q.options[origIdx];
                  const selected = chosen === origIdx;
                  let styleClass =
                    'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]';
                  if (submitted) {
                    if (origIdx === q.correctIndex) {
                      styleClass = 'bg-[var(--accent-mint-soft)] border-emerald-600 font-medium';
                    } else if (selected && origIdx !== q.correctIndex) {
                      styleClass = 'bg-[var(--accent-rose-soft)] border-rose-600';
                    }
                  } else if (selected) {
                    styleClass = 'bg-[var(--accent-blue-soft)] border-[var(--border-strong)] font-medium';
                  }

                  return (
                    <button
                      key={origIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: origIdx }))}
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg border-[1.5px] text-xs sm:text-sm transition flex items-start gap-2.5 cursor-pointer disabled:cursor-default ${styleClass}`}
                    >
                      <span className="font-mono-ui font-bold text-xs mt-0.5 shrink-0">
                        {String.fromCharCode(65 + displayIdx)}.
                      </span>
                      <span className="flex-1 text-[var(--ink-primary)]">
                        <RichText text={opt} interactive={false} />
                      </span>
                    </button>
                  );
                })}
              </div>

              {submitted && (
                <div
                  className={`rounded-lg p-3 text-xs sm:text-sm leading-relaxed flex items-start gap-2 border ${
                    isCorrect
                      ? 'bg-[var(--accent-mint-soft)] border-emerald-600'
                      : isWrong
                        ? 'bg-[var(--accent-rose-soft)] border-rose-600'
                        : ''
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--text-success)] mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 text-[var(--text-danger)] mt-0.5" />
                  )}
                  <div className="text-[var(--ink-primary)]">
                    <strong>{isCorrect ? 'Chính xác! ' : 'Chưa đúng. '}</strong>
                    <RichText text={q.explanation} onNavigateGlossary={onNavigateGlossary} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Submit / Result Bar */}
      <div className="card-framed p-4 flex flex-wrap items-center justify-between gap-3">
        {!submitted ? (
          <>
            <span className="text-xs font-mono-ui text-[var(--ink-secondary)]">
              Đã trả lời {Object.keys(answers).length} / {lesson.quiz.length} câu
            </span>
            <button
              type="button"
              disabled={!allAnswered}
              onClick={handleSubmit}
              className="btn-framed px-5 py-2 text-xs bg-[var(--accent-mint)] text-[var(--ink-primary)]"
            >
              Chấm điểm
            </button>
          </>
        ) : (
          <>
            <div className="text-sm font-mono-ui">
              Kết quả:{' '}
              <strong className={result?.passed ? 'text-[var(--text-success)]' : 'text-[var(--text-danger)]'}>
                {result?.score} / {result?.total} ({Math.round(((result?.score ?? 0) / (result?.total ?? 1)) * 100)}%)
              </strong>{' '}
              —{' '}
              {result?.passed
                ? lessonProgress?.diagramCompleted
                  ? 'Đạt! Bài học đã được đánh dấu hoàn thành.'
                  : 'Đạt điểm Quiz! Xem hết các bước Sơ đồ ở Tab ① để đánh dấu hoàn thành bài.'
                : 'Chưa đạt 70%, thử làm lại nhé.'}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {result && result.wrongIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleRetryWrongOnly}
                  className="btn-framed px-3 py-2 text-xs bg-[var(--accent-peach-soft)] text-[var(--ink-primary)] inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Làm lại {result.wrongIds.length} câu sai
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="btn-framed px-3 py-2 text-xs bg-[var(--bg-surface)] text-[var(--ink-primary)] inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Làm lại hết
              </button>
              {result?.passed && !lessonProgress?.diagramCompleted && onGoToVisual && (
                <button
                  type="button"
                  onClick={onGoToVisual}
                  className="btn-framed px-3.5 py-2 text-xs bg-[var(--accent-blue)] text-[var(--ink-primary)]"
                >
                  Xem hết Sơ đồ Tab ① →
                </button>
              )}
              {result?.passed && onNextLesson && (
                <button
                  type="button"
                  onClick={onNextLesson}
                  className="btn-framed px-4 py-2 text-xs bg-[var(--accent-mint)] text-[var(--ink-primary)]"
                >
                  Qua bài tiếp theo →
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {/* Feynman self-explanation */}
      <section className="card-paper p-5 space-y-2.5">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          <MessageSquareText className="w-4 h-4" />
          Tự giải thích lại (kỹ thuật Feynman)
        </div>
        <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">
          Hãy thử viết 2–3 câu giải thích bài này cho một người bạn không học CNTT. Ghi chú được tự động lưu trên trình duyệt.
        </p>
        <textarea
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            onSaveFeynman(e.target.value);
          }}
          rows={3}
          placeholder="Ví dụ: DNS giống như danh bạ điện thoại của Internet..."
          className="w-full rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--border-strong)]"
        />
      </section>

      {/* Interview Q&A */}
      {lesson.interview.length > 0 && (
        <section className="card-paper p-5 space-y-3">
          <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Câu hỏi phỏng vấn hay gặp
          </div>
          <div className="space-y-2">
            {lesson.interview.map((qa, idx) => {
              const isOpen = !!openInterview[idx];
              return (
                <div key={idx} className="rounded-lg border border-[var(--border-subtle)] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenInterview((p) => ({ ...p, [idx]: !p[idx] }))}
                    className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left bg-[var(--bg-surface)] hover:brightness-95 text-sm font-medium text-[var(--ink-primary)] cursor-pointer"
                  >
                    <span>
                      <RichText text={qa.question} interactive={false} />
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="p-3.5 text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)] bg-[var(--bg-card)]">
                      <RichText text={qa.answer} onNavigateGlossary={onNavigateGlossary} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
