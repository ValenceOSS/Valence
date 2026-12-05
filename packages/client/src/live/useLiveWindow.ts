import { useEffect, useState } from 'react';
import { MINUTE_MS } from '@ValenceCore/tokens/MINUTE_MS';
import { liveWindowAt } from '@ValenceClient/live/liveWindowAt';

const PAST_THE_MINUTE_MS = 25;

/**
 * The span of the guide worth showing, moving on as the clock does, and the time now to light what
 * is on, told just past each minute, when programmes change over, rather than a minute from whenever
 * it was first asked.
 *
 * @returns The span's start and end, and now, all in milliseconds.
 */
const useLiveWindow = (): { from: number; until: number; now: number } => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const ticking: { timer: ReturnType<typeof setTimeout> | null } = { timer: null };
    const tickOnTheMinute = () => {
      ticking.timer = setTimeout(
        () => {
          setNow(Date.now());
          tickOnTheMinute();
        },
        MINUTE_MS - (Date.now() % MINUTE_MS) + PAST_THE_MINUTE_MS,
      );
    };

    tickOnTheMinute();

    return () => {
      if (ticking.timer !== null) {
        clearTimeout(ticking.timer);
      }
    };
  }, []);

  return { ...liveWindowAt(now), now };
};

export { useLiveWindow };
