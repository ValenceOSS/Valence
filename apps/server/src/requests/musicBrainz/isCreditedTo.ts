import { nameKey } from '@ValenceServer/music/nameKey';
import { creditedArtistOf } from '@ValenceServer/requests/musicBrainz/creditedArtistOf';
import type { MusicBrainzReleaseGroup } from '@ValenceServer/requests/musicBrainz/MusicBrainzReleaseGroupSchema';

/**
 * Whether a credit names an artist, as "Bicep & Hammer" names Bicep.
 *
 * @param group - What the credit is on.
 * @param artist - The artist.
 * @returns Whether it does.
 */
const isCreditedTo = (
  group: Pick<MusicBrainzReleaseGroup, 'artist-credit'>,
  artist: string,
): boolean => nameKey(creditedArtistOf(group) ?? '').includes(nameKey(artist));

export { isCreditedTo };
