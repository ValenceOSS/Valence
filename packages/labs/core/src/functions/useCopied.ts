import { useCallback, useEffect, useRef, useState } from 'react';

const SHOWN_MS = 2000;

/**
 * Remembers that something was just copied, for long enough to say so, then forgets it so the
 * button reads as ready to copy again.
 *
 * @param shownMs - How long it counts as just copied, in milliseconds.
 * @returns Whether it was just copied, and a function to call once it has been.
 */
const useCopied = (shownMs: number = SHOWN_MS): { copied: boolean; markCopied: () => void } => {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
      }
    },
    [],
  );

  const markCopied = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
    }

    setCopied(true);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setCopied(false);
    }, shownMs);
  }, [shownMs]);

  return { copied, markCopied };
};

export { useCopied };
