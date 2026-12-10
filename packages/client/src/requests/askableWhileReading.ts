import { musicQueries } from '@ValenceClient/query/musicQueries';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import type { QueryClient } from '@tanstack/react-query';
import type { ArtistDiscography } from '@ValenceContracts/schemas/ArtistDiscography';
import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';
import type { MediaRequestKind, MusicCatalogueHit } from '@ValenceContracts/schemas/MediaRequest';

type AskableGlimpse = Pick<
  CatalogueTitle,
  'kind' | 'id' | 'title' | 'subtitle' | 'year' | 'posterUrl'
>;

/**
 * What is already known about something that can be asked for from the lists read so far — an
 * artist's discography, or a search of the catalogue or of music — to draw the start of its page with while the rest is read:
 * what it is called, who it is by, when it came out and its cover.
 *
 * @param cache - The cache the lists are in.
 * @param kind - What kind of title it is.
 * @param id - The id it was listed under.
 * @returns What is known of it, or nothing where it has not been seen in a list.
 */
const askableWhileReading = (
  cache: QueryClient,
  kind: MediaRequestKind,
  id: string,
): AskableGlimpse | null => {
  for (const [key, discography] of cache.getQueriesData<ArtistDiscography>({
    queryKey: [...musicQueries.key, 'discography'],
  })) {
    const release = kind === 'album' ? discography?.releases.find((one) => one.id === id) : null;
    const artistId = key[2];

    if (release !== undefined && release !== null) {
      return {
        kind,
        id,
        title: release.title,
        subtitle:
          typeof artistId === 'string'
            ? (cache.getQueryData(musicQueries.artist(artistId).queryKey)?.artist.name ?? null)
            : null,
        year: release.year,
        posterUrl: release.coverUrl,
      };
    }
  }

  for (const [, titles] of cache.getQueriesData<CatalogueTitle[]>({
    queryKey: [...requestsQueries.key, 'askable', 'search', kind],
  })) {
    const title = titles?.find((one) => one.id === id);

    if (title !== undefined) {
      return {
        kind,
        id,
        title: title.title,
        subtitle: title.subtitle,
        year: title.year,
        posterUrl: title.posterUrl,
      };
    }
  }

  for (const [, hits] of cache.getQueriesData<MusicCatalogueHit[]>({
    queryKey: [...requestsQueries.key, 'musicCatalogue', kind],
  })) {
    const hit = hits?.find((one) => one.musicBrainzId === id);

    if (hit !== undefined) {
      return {
        kind,
        id,
        title: hit.title,
        subtitle: hit.artist,
        year: hit.year,
        posterUrl: hit.coverUrl,
      };
    }
  }

  return null;
};

export type { AskableGlimpse };

export { askableWhileReading };
