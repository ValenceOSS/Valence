import type { CatalogueTitle } from '@ValenceContracts/schemas/CatalogueTitle';
import { tmdbArt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/tmdbArt';

/**
 * A film or series for the landing's still discover page, with its TMDB poster and where it stands.
 *
 * @param kind - Whether it is a film or a series.
 * @param title - What it is called.
 * @param year - When it came out.
 * @param poster - Its TMDB poster path.
 * @param status - Whether it is already here, asked for, or still to ask for.
 * @returns The title.
 */
const showcaseTitle = (
  kind: 'film' | 'series',
  title: string,
  year: number,
  poster: string,
  status: 'library' | 'requested' | 'askable',
): CatalogueTitle => ({
  kind,
  id: `${kind}-${title}`,
  title,
  subtitle: null,
  year,
  overview: null,
  posterUrl: tmdbArt('w342', poster),
  standing: {
    status,
    mediaId: null,
    requestId: null,
    requestState: status === 'requested' ? 'awaitingApproval' : null,
  },
});

export { showcaseTitle };
