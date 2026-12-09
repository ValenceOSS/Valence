import { baseTitleOf } from '@ValenceServer/requests/musicBrainz/baseTitleOf';
import { tidyAlbumTitle } from '@ValenceServer/music/web/tidyAlbumTitle';
import { releaseGroupCoverUrl } from '@ValenceServer/requests/musicBrainz/releaseGroupCoverUrl';
import type { CatalogueAlbum } from '@ValenceContracts/schemas/MediaRequest';
import type { DiscographyRelease } from '@ValenceContracts/schemas/ArtistDiscography';
import type { ArtistLinks } from '@ValenceServer/music/MusicService';

/**
 * A title as two editions of one album share it: without what an edition adds, and only its letters
 * and digits, whatever their case or accents — so a straight apostrophe in a file's tags and a curly
 * one in MusicBrainz are the same title.
 *
 * @param title - The title.
 * @returns What it is compared by.
 */
const comparedBy = (title: string): string =>
  baseTitleOf(tidyAlbumTitle(title))
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');

/**
 * Everything an artist has put out, newest first, each saying which album in the library it is
 * where there is one: the one tagged with its release group, or else the one called the same once
 * what an edition adds is taken off — so owning the deluxe edition counts as owning the album, and an
 * album is listed once however many editions there are.
 *
 * @param released - What MusicBrainz says the artist put out, a release group each.
 * @param artist - The artist as the library knows them, with the albums of theirs it holds.
 * @returns The releases.
 */
const discographyOf = (
  released: readonly CatalogueAlbum[],
  artist: ArtistLinks,
): DiscographyRelease[] => {
  const byGroup = new Map(
    artist.albums.flatMap((album) =>
      album.releaseGroupId === null ? [] : [[album.releaseGroupId, album.id] as const],
    ),
  );
  const byTitle = new Map(artist.albums.map((album) => [comparedBy(album.title), album.id]));

  return released
    .map((album) => ({
      id: album.id,
      title: album.title,
      type: album.type,
      year: album.firstReleased === null ? null : Number(album.firstReleased.slice(0, 4)),
      released: album.firstReleased ?? '',
      coverUrl: releaseGroupCoverUrl(album.id, {
        title: album.title,
        artist: artist.name,
        type: album.type,
      }),
      albumId: byGroup.get(album.id) ?? byTitle.get(comparedBy(album.title)) ?? null,
    }))
    .toSorted((one, other) => other.released.localeCompare(one.released))
    .map(({ released: _released, ...release }) => release);
};

export { discographyOf };
