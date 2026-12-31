import { useEffect, useState } from "react";
import { StackingMark } from "@ValenceLabs/core/components/StackingMark/StackingMark";
import { splashMarkTurn } from "@ValenceScreens/components/SplashMark/splashMarkTurn";
import type { SplashMarkProps } from "@ValenceScreens/components/SplashMark/SplashMark.types";

const HANDED_OVER_WITHIN_MS = 250;

/**
 * Valence's mark stacking on a splash screen. One splash screen often takes over from another while
 * the app starts, and the mark on the second carries on from where the first had got to rather than
 * stacking from the beginning again, settling from there where it has nothing to wait for.
 *
 * @param isLooping - Whether what is being waited for is still on its way.
 * @param label - What it is read out as.
 */
const SplashMark = ({ isLooping, label }: SplashMarkProps) => {
  const [turn] = useState(() => {
    const now = performance.now();

    if (splashMarkTurn.leftAt !== null && now - splashMarkTurn.leftAt > HANDED_OVER_WITHIN_MS) {
      splashMarkTurn.startedAt = now;
      splashMarkTurn.isLooping = false;
    }

    return { startedAt: splashMarkTurn.startedAt, wasLooping: splashMarkTurn.isLooping };
  });

  useEffect(() => {
    splashMarkTurn.leftAt = null;

    return () => {
      splashMarkTurn.leftAt = performance.now();
    };
  }, []);

  useEffect(() => {
    splashMarkTurn.isLooping = isLooping;
  }, [isLooping]);

  return (
    <StackingMark
      isLooping={isLooping}
      wasLooping={turn.wasLooping}
      startedAt={turn.startedAt}
      label={label}
      className="h-16"
    />
  );
};

SplashMark.displayName = "SplashMark";

export { SplashMark };
