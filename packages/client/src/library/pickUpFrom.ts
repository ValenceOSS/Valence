import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { ShowDetail } from '@ValenceContracts/schemas/Show';

type PickedUp = {
  episode: MediaSummary;
  startSeconds: number;
  isResuming: boolean;
};

/**
 * Works out which episode a viewer means when they press the one play button on a programme: the one
 * they watched last, where they stopped part-way through it, or the next they have not finished
 * after it where they finished it; and where nothing says when they watched what, the first they
 * were part-way through, or the first they have not finished, or the very first if they have never
 * watched any of it. An episode left in its end credits for the next one is then passed over for
 * the one they went on to. One button rather than a choice, because the answer is nearly always
 * obvious and being asked is worse than being wrong occasionally.
 *
 * @param show - The programme and its episodes.
 * @param progress - How to ask where a given episode was left, whether it was finished and when it
 *   was last watched, in milliseconds.
 * @returns The episode, where to start it and whether that counts as resuming, or null where the
 *   programme has no episodes at all.
 */
const pickUpFrom = (
  show: ShowDetail,
  {
    resumeFor,
    isFinished,
    watchedAt,
  }: {
    resumeFor?: ((mediaId: string) => number | null) | undefined;
    isFinished?: ((mediaId: string) => boolean) | undefined;
    watchedAt?: ((mediaId: string) => number | null) | undefined;
  } = {},
): PickedUp | null => {
  const episodes = show.seasons.flatMap((season) => season.episodes);

  if (episodes.length === 0) {
    return null;
  }

  const latest = episodes.reduce<{ at: number; place: number } | null>((best, episode, place) => {
    const at = watchedAt?.(episode.id) ?? null;

    return at === null || (best !== null && best.at >= at) ? best : { at, place };
  }, null);
  const last = latest === null ? undefined : episodes[latest.place];

  if (latest !== null && last !== undefined) {
    const stoppedAt = resumeFor?.(last.id) ?? null;

    if (stoppedAt !== null) {
      return { episode: last, startSeconds: Math.floor(stoppedAt), isResuming: true };
    }

    const after = episodes
      .slice(latest.place + 1)
      .find((episode) => isFinished?.(episode.id) !== true);

    if (after !== undefined) {
      const carriedTo = resumeFor?.(after.id) ?? null;

      return {
        episode: after,
        startSeconds: Math.floor(carriedTo ?? 0),
        isResuming: carriedTo !== null,
      };
    }
  }

  const halfWatched = episodes.find((episode) => (resumeFor?.(episode.id) ?? null) !== null);

  if (halfWatched !== undefined) {
    return {
      episode: halfWatched,
      startSeconds: Math.floor(resumeFor?.(halfWatched.id) ?? 0),
      isResuming: true,
    };
  }

  const next = episodes.find((episode) => isFinished?.(episode.id) !== true) ?? episodes[0];

  return next === undefined ? null : { episode: next, startSeconds: 0, isResuming: false };
};

export { pickUpFrom };
