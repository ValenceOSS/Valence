import { songKeyOf } from '@ValenceServer/requests/catalogue/songKeyOf';
import type { SongFacts } from '@ValenceContracts/schemas/MediaRequest';
import type { MusicQuality } from '@ValenceContracts/schemas/ParsedRelease';
import type { CatalogueLookup } from '@ValenceServer/requests/catalogue/CatalogueLookup';

/**
 * Where the libraries hold a song: on its album, by its MusicBrainz release group, as a track of its
 * title, the copy of the album a request already points at first, then a lossless one.
 *
 * @param lookup - The libraries, looked into by catalogue ids.
 * @param title - The song's title.
 * @param song - Its album.
 * @param albumId - The library's album a request already points at, if any.
 * @returns The album holding it and the song's quality, or nothing where none does.
 */
const heldSongIn = async (
  lookup: Pick<CatalogueLookup, 'songs'>,
  title: string,
  song: Pick<SongFacts, 'albumMusicBrainzId'> | null | undefined,
  albumId: string | null = null,
): Promise<{ albumId: string; quality: MusicQuality } | undefined> =>
  song === null || song === undefined
    ? undefined
    : (await lookup.songs([{ releaseGroupId: song.albumMusicBrainzId, title, albumId }])).get(
        songKeyOf(song.albumMusicBrainzId, title),
      );

export { heldSongIn };
