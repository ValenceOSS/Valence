import type { MusicTrack } from '@ValenceContracts/schemas/Music';
import type { MusicSummary } from '@ValenceContracts/schemas/HistorySummary';
import type { PlayCount } from '@ValenceServer/music/mixes/MusicPlays';

/**
 * Sums up a profile's music: how many plays, and how long it listened, counting each play as the
 * whole song. A play of a song the account can no longer reach is left out.
 *
 * @param counts - How many times each song was played.
 * @param tracks - The songs the account can still reach among them.
 * @returns The summary.
 */
const summariseMusic = (
  counts: readonly PlayCount[],
  tracks: readonly MusicTrack[],
): MusicSummary => {
  const lengths = new Map(tracks.map((track) => [track.id, track.durationSeconds]));
  const reached = counts.flatMap((count) => {
    const length = lengths.get(count.trackId);

    return length === undefined ? [] : [{ plays: count.plays, seconds: count.plays * length }];
  });

  return {
    secondsListened: Math.round(reached.reduce((all, one) => all + one.seconds, 0)),
    plays: reached.reduce((all, one) => all + one.plays, 0),
  };
};

export { summariseMusic };
