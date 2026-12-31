import type { AudibleBook } from "@ValenceServer/books/discover/AudibleBook";
import type { AudiobookPreferenceStore } from "@ValenceServer/books/discover/AudiobookPreferenceStore";
import type { SeriesNews } from "@ValenceServer/books/discover/SeriesNews";

type CheckFollowedSeriesOptions = {
  store: AudiobookPreferenceStore;
  series: (seriesAsin: string) => Promise<AudibleBook[]>;
  tell: (news: SeriesNews) => Promise<void>;
  onEach?: (done: number, of: number) => void;
};

/**
 * Looks at every series somebody follows for books Audible did not list last time, and for books
 * whose release date has been set or moved, and tells of each. A series looked at for the first
 * time is only remembered, so following one does not announce every book it already has.
 *
 * @param options - Where follows and what was seen are kept, how a series is read, and who to tell.
 * @returns How many pieces of news there were.
 */
const checkFollowedSeries = async ({
  store,
  series,
  tell,
  onEach,
}: CheckFollowedSeriesOptions): Promise<number> => {
  const followed = await store.followedSeries();
  let told = 0;

  for (const [at, { seriesAsin, name }] of followed.entries()) {
    const books = await series(seriesAsin);
    const seen = await store.seen(seriesAsin);

    if (books.length > 0 && seen.size > 0) {
      for (const book of books) {
        const was = seen.get(book.asin);
        const change = was === undefined ? "added" : was !== book.releaseDate ? "dated" : null;

        if (change !== null) {
          told += 1;
          await tell({
            seriesAsin,
            series: book.series?.name ?? name,
            asin: book.asin,
            title: book.title,
            author: book.authors[0] ?? null,
            releaseDate: book.releaseDate,
            change,
          });
        }
      }
    }

    await store.see(seriesAsin, books);
    onEach?.(at + 1, followed.length);
  }

  return told;
};

export { checkFollowedSeries };
