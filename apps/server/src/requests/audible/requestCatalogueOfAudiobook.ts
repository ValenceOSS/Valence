import { RequestCatalogueSchema } from '@ValenceContracts/schemas/MediaRequest';
import type { RequestCatalogue } from '@ValenceContracts/schemas/MediaRequest';
import type { AudiobookFound } from '@ValenceServer/books/matching/AudiobookFound';

/**
 * What Audible says of one recording of a book, in the shape a request keeps of what was asked
 * for: its title, the year it came out, what it is about, its cover and who wrote it, with the one
 * narration asked for — its narrators and how long it lasts — so a release is held to that
 * recording rather than any other.
 *
 * @param found - The recording, as Audible sells it.
 * @returns What a request keeps of it.
 */
const requestCatalogueOfAudiobook = (found: AudiobookFound): RequestCatalogue => {
  const runtimeMinutes =
    found.runtimeSeconds === null || found.runtimeSeconds <= 0
      ? null
      : Math.max(1, Math.round(found.runtimeSeconds / 60));

  return RequestCatalogueSchema.parse({
    title: found.title,
    year: found.year,
    aliases: found.subtitle === null ? [] : [`${found.title}: ${found.subtitle}`],
    overview: found.overview,
    posterUrl: found.coverUrl,
    runtimeMinutes,
    artist: found.authors[0] ?? null,
    isEnded: true,
    narrations:
      found.asin === null
        ? []
        : [
            {
              asin: found.asin,
              narrators: found.narrators.slice(0, 20),
              runtimeMinutes,
              series: found.series?.name ?? null,
              seriesPosition: found.series?.position?.toString() ?? null,
            },
          ],
  });
};

export { requestCatalogueOfAudiobook };
