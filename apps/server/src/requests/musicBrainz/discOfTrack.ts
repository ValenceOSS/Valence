import type { AlbumTrack } from '@ValenceContracts/schemas/MediaRequest';

/**
 * Which disc of an album a track is on, counting each disc as starting where the places start
 * again at one, as an album's tracks are listed disc after disc.
 *
 * @param tracks - The album's tracks, in order.
 * @param at - Where the track is among them.
 * @returns The disc, counted from one, or null for an album of one disc.
 */
const discOfTrack = (tracks: readonly Pick<AlbumTrack, 'place'>[], at: number): number | null => {
  const starts = tracks.flatMap((track, index) => (track.place === 1 ? [index] : []));

  return starts.length < 2 ? null : Math.max(1, starts.filter((index) => index <= at).length);
};

export { discOfTrack };
