import { nameKey } from '@ValenceServer/music/nameKey';

/**
 * The key a song is known by on an album, however its title is spelled or cased.
 *
 * @param releaseGroupId - The album's release group's MusicBrainz id.
 * @param title - The song's title.
 * @returns The key.
 */
const songKeyOf = (releaseGroupId: string, title: string): string =>
  `${releaseGroupId}/${nameKey(title)}`;

export { songKeyOf };
