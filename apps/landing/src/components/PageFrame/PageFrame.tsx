import { useEffect, useState } from 'react';
import { useReducedMotionConfig } from 'motion/react';
import { useHasOpened } from '@ValenceLanding/components/LandingSplash/useHasOpened';

const FRAMES_AFTER_MS = 80;

/**
 * A frame drawn round the window, black in dark mode and white in light, easing in from the edges
 * to a narrow border with rounded inner corners, so the page scrolls inside it like a screen. It
 * comes in just after the page opens, once the splash has gone, never takes a click, and whoever
 * asked for stillness sees it already in place. It marks the page as framed, which sets how wide the border
 * is, so the bar across the top moves in with it.
 */
const PageFrame = () => {
  const isStill = useReducedMotionConfig() === true;
  const hasOpened = useHasOpened();
  const [isFramed, setIsFramed] = useState(isStill);

  useEffect(() => {
    const root = document.documentElement;

    if (isFramed) {
      root.dataset.framed = '';
    }

    return () => {
      delete root.dataset.framed;
    };
  }, [isFramed]);

  useEffect(() => {
    if (!hasOpened) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setIsFramed(true);
    }, FRAMES_AFTER_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [hasOpened]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-[var(--page-frame,0px)] z-[90] rounded-[calc(var(--page-frame,0px)*1.65)] shadow-[0_0_0_100vmax_var(--page-frame-colour)] motion-safe:transition-[inset,border-radius] motion-safe:duration-[500ms] motion-safe:ease-[cubic-bezier(0.23,1,0.32,1)]"
    />
  );
};

PageFrame.displayName = 'PageFrame';

export { PageFrame };
