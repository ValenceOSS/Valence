import type { MusicBrainzReleaseGroup } from '@ValenceServer/requests/musicBrainz/MusicBrainzReleaseGroupSchema';

/**
 * How well a kind of release stands for a song: an album first, then an EP or single, then
 * anything else, so a song on an album and a dozen compilations is known by its album.
 *
 * @param group - The release group.
 * @returns Its rank, lowest first.
 */
const rankOfReleaseGroup = (
  group: Pick<MusicBrainzReleaseGroup, 'primary-type' | 'secondary-types'>,
): number =>
  group['secondary-types'].length > 0
    ? 3
    : group['primary-type'] === 'Album'
      ? 0
      : group['primary-type'] === 'EP' || group['primary-type'] === 'Single'
        ? 1
        : 2;

export { rankOfReleaseGroup };
