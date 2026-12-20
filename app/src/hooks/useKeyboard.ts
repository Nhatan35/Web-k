import { useEffect } from 'react';

interface UseKeyboardOptions {
  enabled: boolean;
  onPrev: () => void;
  onNext: () => void;
  onReplay: () => void;
  onTogglePause: () => void;
}

export function useKeyboard({
  enabled,
  onPrev,
  onNext,
  onReplay,
  onTogglePause,
}: UseKeyboardOptions) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        onNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onPrev();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        onReplay();
      } else if (e.code === 'Space') {
        e.preventDefault();
        onTogglePause();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onPrev, onNext, onReplay, onTogglePause]);
}
