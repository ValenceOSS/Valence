import type { Book } from '@ValenceContracts/schemas/Book';
import { say } from '@ValenceI18n/say';

type PlaceInSeries = { word: string; label: string };

/**
 * A book's place in its series, where it is part of one and its place is known: as short as it can
 * be said on its cover, such as "#2", and in full, naming the series, for hovering over it or for
 * anybody who cannot see it.
 *
 * @param book - The book.
 * @returns Its place both ways, or nothing.
 */
const placeInSeries = (book: Book): PlaceInSeries | null => {
  if (book.series === null || book.series === undefined || book.series.position === null) {
    return null;
  }

  const position = book.series.position.toString();

  return {
    word: say('client.books.placeInSeries.position', { position }),
    label: say('screens.adminArea.fileStreams.seriesAndPosition', {
      series: book.series.name,
      position,
    }),
  };
};

export type { PlaceInSeries };

export { placeInSeries };
