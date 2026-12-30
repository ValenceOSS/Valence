import { useEffect, useState } from "react";

const QUICK_FRAME_MS = 25;

const QUICK_FRAMES_WANTED = 3;

const WAITS_AT_MOST_MS = 500;

/**
 * Whether the page has got back to drawing frames quickly since something heavy arrived, so that an
 * animation drawn from the page itself starts once the work is behind it rather than being frozen
 * partway by it. A device that never draws quickly, or a page that is hidden and draws nothing, is
 * waited for only so long.
 *
 * @param hasArrived - Whether what makes the page work has arrived.
 * @returns Whether frames are coming quickly again since it did.
 */
const useFramesHaveSettled = (hasArrived: boolean): boolean => {
  const [hasSettled, setHasSettled] = useState(false);

  useEffect(() => {
    if (!hasArrived) {
      return;
    }

    let frame = 0;
    let quick = 0;
    let last: number | null = null;

    const stopWatching = () => {
      cancelAnimationFrame(frame);
      clearTimeout(atTheLatest);
    };

    const settle = () => {
      stopWatching();
      setHasSettled(true);
    };

    const watch = (now: number) => {
      quick = last !== null && now - last <= QUICK_FRAME_MS ? quick + 1 : 0;
      last = now;

      if (quick >= QUICK_FRAMES_WANTED) {
        settle();
      } else {
        frame = requestAnimationFrame(watch);
      }
    };

    const atTheLatest = setTimeout(settle, WAITS_AT_MOST_MS);

    frame = requestAnimationFrame(watch);

    return () => {
      stopWatching();
      setHasSettled(false);
    };
  }, [hasArrived]);

  return hasArrived && hasSettled;
};

export { useFramesHaveSettled };
