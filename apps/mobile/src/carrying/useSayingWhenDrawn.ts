import { useCallback, useContext, useLayoutEffect, useRef } from 'react';
import { WAITS_FOR_DRAWING } from '@ValenceMobile/carrying/WAITS_FOR_DRAWING';

/**
 * Lets a picture say when it has been drawn to a carried thing it is part of, so a face or a mark
 * flying in is only handed over once what takes it over shows the same, and says whether it is
 * part of one, so it draws at once rather than fading in.
 *
 * @param what - The picture being drawn, or nothing while there is none to wait for.
 * @returns Whether it is part of a carried thing, and what to call once it is drawn or cannot be.
 */
const useSayingWhenDrawn = (what: string | null): { isCarried: boolean; drawn: () => void } => {
  const waiting = useContext(WAITS_FOR_DRAWING);
  const finish = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    if (waiting === null || what === null) {
      return undefined;
    }

    const done = waiting.waitFor();

    finish.current = done;

    return () => {
      finish.current = null;
      done();
    };
  }, [waiting, what]);

  const drawn = useCallback(() => {
    finish.current?.();
    finish.current = null;
  }, []);

  return { isCarried: waiting !== null, drawn };
};

export { useSayingWhenDrawn };
