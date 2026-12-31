import type { ViewingTally } from "@ValenceServer/history/ViewingTally";

/**
 * Adds viewings up into one tally for each profile and title, which is what is kept of them once
 * they are too old to keep one by one: the seconds watched and how many times it was finished. A
 * tally already kept adds in the same way, so older tallies and newer viewings come out as one.
 *
 * @param viewings - The viewings and tallies to add up, a viewing finished once or not at all.
 * @returns One tally for each profile and title among them.
 */
const tallyViewings = (viewings: readonly ViewingTally[]): ViewingTally[] => {
  const tallies = new Map<string, ViewingTally>();

  for (const viewing of viewings) {
    const key = `${viewing.profileId}\u0000${viewing.mediaItemId}`;
    const held = tallies.get(key);

    tallies.set(key, {
      profileId: viewing.profileId,
      mediaItemId: viewing.mediaItemId,
      secondsWatched: (held?.secondsWatched ?? 0) + viewing.secondsWatched,
      timesFinished: (held?.timesFinished ?? 0) + viewing.timesFinished,
    });
  }

  return [...tallies.values()];
};

export { tallyViewings };
