import { reduceTitle } from '@ValenceCore/releases/reduceTitle';

/**
 * The key a song is known by on an album, however its title is spelled, cased or punctuated.
 *
 * @param releaseGroupId - The album's release group's MusicBrainz id.
 * @param title - The song's title.
 * @returns The key.
 */
const songKeyOf = (releaseGroupId: string, title: string): string =>
  `${releaseGroupId}/${reduceTitle(title)}`;

export { songKeyOf };
