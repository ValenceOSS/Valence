import { readFromServer } from '@ValenceClient/query/readFromServer';
import { CataloguePageSchema } from '@ValenceContracts/schemas/CatalogueTitle';
import type { CataloguePage } from '@ValenceContracts/schemas/CatalogueTitle';

/**
 * Reads the albums or artists most listened to now, of every genre or of one, each saying where it
 * stands with this server.
 *
 * @param kind - Whether the albums or the artists.
 * @param genre - Deezer's id for the genre, or 0 for every genre.
 * @param country - The country whose chart, as two letters, or nothing for the server's own.
 * @returns The whole chart, as one page.
 */
const fetchMusicChart = (
  kind: 'album' | 'artist',
  genre: number,
  country: string | null = null,
): Promise<CataloguePage> =>
  readFromServer(
    `/api/requests/catalogue/music-chart?${new URLSearchParams({
      kind,
      genre: genre.toString(),
      ...(country === null ? {} : { country }),
    }).toString()}`,
    CataloguePageSchema,
  );

export { fetchMusicChart };
