import { useEffect, useRef, useState } from 'react';

type Stop = [number, number, number, number];

const STOPS = 5;

/**
 * Pads a list of colour stops to a fixed length by repeating the last, so two lists of different
 * lengths can be blended stop by stop.
 *
 * @param stops - The stops.
 * @returns Exactly five stops.
 */
const padStops = (stops: readonly Stop[]): Stop[] =>
  Array.from({ length: STOPS }, (_, at) => stops[Math.min(at, stops.length - 1)] ?? [0, 0, 0, 1]);

/**
 * Follows a list of colour stops, easing from the last ones to new ones over a moment rather than
 * jumping, so the sheets of light change colour as a fade.
 *
 * @param target - The stops to arrive at.
 * @param durationMs - How long the fade takes.
 * @param isStill - Whether to jump straight there, for whoever asked for stillness.
 * @returns The stops to draw with right now.
 */
const useFadingStops = (target: readonly Stop[], durationMs: number, isStill: boolean): Stop[] => {
  const padded = padStops(target);
  const key = padded.map((stop) => stop.join(',')).join('|');
  const [shown, setShown] = useState<Stop[]>(padded);
  const shownRef = useRef(shown);
  const goalRef = useRef(padded);

  useEffect(() => {
    shownRef.current = shown;
    goalRef.current = padded;
  });

  useEffect(() => {
    const goal = goalRef.current;

    if (isStill) {
      setShown(goal);

      return undefined;
    }

    const from = shownRef.current;
    const startedAt = performance.now();
    let frame = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startedAt) / durationMs);
      const eased = 1 - (1 - t) ** 3;

      setShown(
        goal.map((stop, at) => {
          const before = from[at] ?? stop;

          const blend = (channel: 0 | 1 | 2 | 3) =>
            before[channel] + (stop[channel] - before[channel]) * eased;

          return [blend(0), blend(1), blend(2), blend(3)];
        }),
      );

      if (t < 1) {
        frame = requestAnimationFrame(step);
      }
    };

    frame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [key, durationMs, isStill]);

  return shown;
};

export { useFadingStops };
export type { Stop };
