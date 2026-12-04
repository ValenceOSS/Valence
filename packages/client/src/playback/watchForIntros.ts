import type { MediaSegment } from '@ValenceContracts/schemas/MediaSegment';

type IntroWatch = {
  lastSeconds: number;
  runFrom: number;
  isOpening: boolean;
  settled: readonly number[];
};

const ARRIVES_WITHIN_SECONDS = 5;

const PLAYS_ON_WITHIN_SECONDS = 3;

const DRIFTS_BACK_SECONDS = 0.5;

const A_MOMENT_SECONDS = 2;

/**
 * Follows a viewing from moment to moment and says when it has just played into an intro it should
 * skip: once per intro, only where it was reached by playing rather than by moving to it, and only
 * where the viewing began before the intro or within a moment of its start.
 *
 * @param watch - What has been seen of this viewing so far, or null before the player has arrived
 *   where it was asked to begin.
 * @param opensAt - Where the player was asked to begin, so a moment left over from before it got
 *   there is not mistaken for the start.
 * @param segments - The item's marked stretches.
 * @param seconds - Where the player is now.
 * @returns What has been seen once this moment is counted, and the intro to skip now, if any.
 */
const watchForIntros = ({
  watch,
  opensAt,
  segments,
  seconds,
}: {
  watch: IntroWatch | null;
  opensAt: number;
  segments: readonly MediaSegment[];
  seconds: number;
}): { watch: IntroWatch | null; skip: MediaSegment | null } => {
  if (watch === null && Math.abs(seconds - opensAt) > ARRIVES_WITHIN_SECONDS) {
    return { watch: null, skip: null };
  }

  const isPlayedOn =
    watch !== null &&
    seconds >= watch.lastSeconds - DRIFTS_BACK_SECONDS &&
    seconds - watch.lastSeconds <= PLAYS_ON_WITHIN_SECONDS;
  const run =
    watch === null
      ? { runFrom: seconds, isOpening: true, settled: [] }
      : isPlayedOn
        ? watch
        : { runFrom: seconds, isOpening: false, settled: watch.settled };
  const intro = segments.find(
    (segment) =>
      segment.kind === 'intro' &&
      seconds >= segment.startSeconds &&
      seconds < segment.endSeconds &&
      !run.settled.includes(segment.startSeconds),
  );
  const seen = { lastSeconds: seconds, runFrom: run.runFrom, isOpening: run.isOpening };

  if (intro === undefined) {
    return { watch: { ...seen, settled: run.settled }, skip: null };
  }

  const isReachedByPlaying = run.isOpening
    ? run.runFrom <= intro.startSeconds + A_MOMENT_SECONDS
    : run.runFrom < intro.startSeconds;

  return {
    watch: { ...seen, settled: [...run.settled, intro.startSeconds] },
    skip: isReachedByPlaying ? intro : null,
  };
};

export type { IntroWatch };

export { watchForIntros, ARRIVES_WITHIN_SECONDS, A_MOMENT_SECONDS };
