import { hoursInWords } from '@ValenceCore/functions/hoursInWords';
import { isVideoKind } from '@ValenceContracts/functions/isVideoKind';
import type { HistorySummary } from '@ValenceContracts/schemas/HistorySummary';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const SECONDS_IN_AN_HOUR = 3600;

type Statistic = {
  id: 'watching' | 'music' | 'books';
  title: string;
  line: string;
  time: string | null;
};

/**
 * Writes the line under a kind's name: each count above nought, so the line never says nought of
 * anything.
 *
 * @param counts - The counts, each with how to write it.
 * @returns The line.
 */
const lineOf = (counts: readonly [number, (count: number) => string][]) =>
  counts
    .filter(([count]) => count > 0)
    .map(([count, write]) => write(count))
    .join(' · ');

/**
 * Writes a number of seconds as a person says a length of time, or nothing where there are none.
 *
 * @param seconds - The seconds.
 * @returns The time in words, if there was any.
 */
const timeOf = (seconds: number) =>
  seconds > 0 ? hoursInWords(seconds / SECONDS_IN_AN_HOUR) : null;

/**
 * What a profile has watched, heard and read, as a row for each kind of library the server has:
 * films, series and anime together, then music, then books with audiobooks, each with its counts in
 * a line and the time spent on it. A kind with nothing in the figures is left out.
 *
 * @param summary - The figures, for whichever range was asked for.
 * @param kinds - The kinds of library the server has.
 * @returns The rows, in that order.
 */
const statisticsOf = (summary: HistorySummary, kinds: ReadonlySet<LibraryKind>): Statistic[] => {
  const { watching, music, books } = summary;
  const booksRead = kinds.has('books') ? books.booksFinished : 0;
  const booksOnTheGo = kinds.has('books') ? books.booksStarted : 0;
  const audiobooksHeard = kinds.has('audiobooks') ? books.audiobooksFinished : 0;
  const secondsHeard = kinds.has('audiobooks') ? books.secondsListened : 0;

  return [
    ...([...kinds].some(isVideoKind) &&
    watching.secondsWatched +
      watching.filmsFinished +
      watching.episodesFinished +
      watching.showsWatched >
      0
      ? [
          {
            id: 'watching' as const,
            title: say('common.filmsAndShows'),
            line: lineOf([
              [watching.filmsFinished, (count) => sayCount('common.count.films', count)],
              [watching.episodesFinished, (count) => sayCount('common.count.episodes', count)],
              [watching.showsWatched, (count) => sayCount('common.count.shows', count)],
            ]),
            time: timeOf(watching.secondsWatched),
          },
        ]
      : []),
    ...(kinds.has('music') && music.plays > 0
      ? [
          {
            id: 'music' as const,
            title: say('common.music'),
            line: lineOf([[music.plays, (count) => sayCount('common.count.plays', count)]]),
            time: timeOf(music.secondsListened),
          },
        ]
      : []),
    ...(booksRead + booksOnTheGo + audiobooksHeard + secondsHeard > 0
      ? [
          {
            id: 'books' as const,
            title: say('common.books'),
            line: lineOf([
              [booksRead, (count) => sayCount('screens.accountArea.count.booksRead', count)],
              [booksOnTheGo, (count) => sayCount('screens.accountArea.count.booksOnTheGo', count)],
              [
                audiobooksHeard,
                (count) => sayCount('screens.accountArea.count.audiobooksHeard', count),
              ],
            ]),
            time: timeOf(secondsHeard),
          },
        ]
      : []),
  ];
};

export { statisticsOf };
