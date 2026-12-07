import { useEffect, useState } from 'react';
import { useReducedMotionConfig } from 'motion/react';

const AFTER_LIGHT_MS = 2600;

/**
 * A frame drawn round the window, black in dark mode and white in light, once the page has loaded, easing in from the edges to a
 * narrow border with rounded inner corners, so the page scrolls inside it like a screen. It waits
 * until the hero's light has finished fading in, never takes a click, and whoever asked for
 * stillness sees it already in place. It marks the page as framed, which sets how wide the border
 * is, so the bar across the top moves in with it.
 */
const PageFrame = () => {
  const isStill = useReducedMotionConfig() === true;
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
    const mountedAt = performance.now();
    let timer = 0;

    const frame = () => {
      timer = window.setTimeout(
        () => {
          setIsFramed(true);
        },
        Math.max(0, AFTER_LIGHT_MS - (performance.now() - mountedAt)),
      );
    };

    if (document.readyState === 'complete') {
      frame();
    } else {
      window.addEventListener('load', frame, { once: true });
    }

    return () => {
      window.removeEventListener('load', frame);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-[var(--page-frame,0px)] z-[90] rounded-[calc(var(--page-frame,0px)*1.65)] shadow-[0_0_0_100vmax_var(--page-frame-colour)] motion-safe:transition-[inset,border-radius] motion-safe:duration-[900ms] motion-safe:ease-[cubic-bezier(0.23,1,0.32,1)]"
    />
  );
};

PageFrame.displayName = 'PageFrame';

export { PageFrame };
