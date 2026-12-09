import { useQuery } from '@tanstack/react-query';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import type { EditorsPlaylist } from '@ValenceContracts/schemas/MusicEditors';

/**
 * The editors' playlist a playlist follows, while the editors are still showing it.
 *
 * @param catalogueUrl - Where in the catalogue the playlist is read from, or nothing for one of a
 *   profile's own.
 * @returns The editors' playlist, or nothing.
 */
const useEditorsPlaylistOf = (catalogueUrl: string | null): EditorsPlaylist | null => {
  const followed = useQuery({
    ...musicQueries.editors(),
    enabled: catalogueUrl !== null,
    select: (shelves) =>
      shelves.flatMap((shelf) => shelf.playlists).find((one) => one.url === catalogueUrl) ?? null,
  });

  return catalogueUrl === null ? null : (followed.data ?? null);
};

export { useEditorsPlaylistOf };
