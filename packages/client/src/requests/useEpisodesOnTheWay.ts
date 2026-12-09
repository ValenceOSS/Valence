import { useQuery } from '@tanstack/react-query';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import type { CatalogueStanding, EpisodeOnTheWay } from '@ValenceContracts/schemas/CatalogueTitle';

const FOLLOWED_EVERY_MS = 30_000;

/**
 * The episodes of a series somebody asked for and how far each has got, with the request they are
 * on, read again every half a minute while any is on its way so a page showing them keeps up as a
 * request is approved and its episodes download. Nothing is read for a series with no catalogue
 * id, or where whoever is looking may not ask.
 *
 * @param tmdbId - The series' catalogue id, or nothing where it has none or may not be asked for.
 * @returns Each episode on its way, where the series' request stands, and whether that has been
 *   read, so nothing is offered on the strength of a list not read yet.
 */
const useEpisodesOnTheWay = (
  tmdbId: number | null,
): { episodes: EpisodeOnTheWay[]; standing: CatalogueStanding | null; isRead: boolean } => {
  const asked = useQuery({
    ...requestsQueries.askable('series', tmdbId === null ? null : String(tmdbId)),
    refetchInterval: (query) =>
      (query.state.data?.episodesOnTheWay.length ?? 0) > 0 ? FOLLOWED_EVERY_MS : false,
  });

  return {
    episodes: asked.data?.episodesOnTheWay ?? [],
    standing: asked.data?.standing ?? null,
    isRead: asked.isSuccess,
  };
};

export { useEpisodesOnTheWay };
