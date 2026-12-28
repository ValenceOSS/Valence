import { useEffect, useState } from 'react';
import { StackingMark } from '@ValenceLabs/core/components/StackingMark/StackingMark';
import { splashMarkTurn } from './splashMarkTurn';
import type { SplashMarkProps } from './SplashMark.types';

const HANDED_OVER_WITHIN_MS = 250;

/**
 * Valence's mark stacking on a splash screen. One splash screen often takes over from another while
 * the app starts, and the mark on the second carries on from where the first had got to rather than
 * stacking from the beginning again.
 *
 * @param isLooping - Whether what is being waited for is still on its way.
 * @param label - What it is read out as.
 */
const SplashMark = ({ isLooping, label }: SplashMarkProps) => {
  const [startedAt] = useState(() => {
    const now = performance.now();

    if (splashMarkTurn.leftAt !== null && now - splashMarkTurn.leftAt > HANDED_OVER_WITHIN_MS) {
      splashMarkTurn.startedAt = now;
    }

    return splashMarkTurn.startedAt;
  });

  useEffect(() => {
    splashMarkTurn.leftAt = null;

    return () => {
      splashMarkTurn.leftAt = performance.now();
    };
  }, []);

  return (
    <StackingMark isLooping={isLooping} startedAt={startedAt} label={label} className="h-16" />
  );
};

SplashMark.displayName = 'SplashMark';

export { SplashMark };
