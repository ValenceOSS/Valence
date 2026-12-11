import { heldSongIn } from '@ValenceServer/requests/arrivals/heldSongIn';
import type { HeldInLibrary, RequestCatalogue } from '@ValenceContracts/schemas/MediaRequest';
import type { CatalogueLookup } from '@ValenceServer/requests/catalogue/CatalogueLookup';

/**
 * What a library already holds of a song a request is for, as the requests service is told it, so
 * it is not fetched again: the song, by its recording, where its album is held with a track of its
 * title, and at that track's quality.
 *
 * @param lookup - What the library holds.
 * @param catalogue - The song, as the catalogue describes it.
 * @returns What is held.
 */
const heldSongOf = async (
  lookup: Pick<CatalogueLookup, 'songs'>,
  catalogue: Pick<RequestCatalogue, 'title' | 'song'>,
): Promise<HeldInLibrary> => {
  const song = catalogue.song ?? null;
  const held = await heldSongIn(lookup, catalogue.title, song);

  return {
    mediaId: null,
    episodes: [],
    folder: null,
    seasonFolders: [],
    albums:
      song === null || held === undefined ? [] : [{ id: song.recordingId, quality: held.quality }],
  };
};

export { heldSongOf };
