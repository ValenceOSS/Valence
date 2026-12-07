import { useEffect, useRef } from 'react';
import { useReducedMotionConfig } from 'motion/react';
import { startDottedWord } from './startDottedWord';
import type { DitheredWordProps, DottedWordLook } from './DitheredWord.types';

/**
 * A word written large in dots, small and dim at rest, each swelling and brightening a moment
 * after the pointer passes, in a ripple out from where it went.
 *
 * @param word - What it spells.
 */
const DitheredWord = ({ word }: DitheredWordProps) => {
  const isStill = useReducedMotionConfig() === true;
  const surface = useRef<HTMLCanvasElement>(null);
  const look = useRef<DottedWordLook>({ word, isStill });
  const redraw = useRef<(() => void) | null>(null);

  useEffect(() => {
    look.current = { word, isStill };
    redraw.current?.();
  }, [word, isStill]);

  useEffect(() => {
    if (surface.current === null) {
      return undefined;
    }

    const drawing = startDottedWord(surface.current, () => look.current);

    redraw.current = drawing.redraw;

    return () => {
      redraw.current = null;
      drawing.stop();
    };
  }, []);

  return (
    <canvas
      ref={surface}
      aria-hidden
      className="block h-[13vw] w-full select-none text-[22vw] font-bold tracking-tighter text-text xl:h-[12rem] xl:text-[20rem]"
    />
  );
};

DitheredWord.displayName = 'DitheredWord';

export { DitheredWord };
