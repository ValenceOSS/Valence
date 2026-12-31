import type {
  AudiobookDiscovery,
  AudiobookShelf,
  DiscoveredAudiobook,
} from "@ValenceContracts/schemas/AudiobookDiscovery";
import type { AudiobookPreferences } from "@ValenceContracts/schemas/AudiobookPreferences";
import type { Book, BookListening } from "@ValenceContracts/schemas/Book";
import type { OpenLibraryBook } from "@ValenceServer/requests/openLibrary/OpenLibraryBook";
import type { AudibleBook } from "@ValenceServer/books/discover/AudibleBook";
import { bookKeyOf } from "@ValenceServer/books/discover/bookKeyOf";
import { createBookMatcher } from "@ValenceServer/books/discover/createBookMatcher";

type AudiobookDiscoveryOptions = {
  owned: () => Promise<Book[]>;
  listened: () => Promise<BookListening[]>;
  preferences: AudiobookPreferences;
  find: (title: string, author: string | null) => Promise<AudibleBook | null>;
  series: (seriesAsin: string) => Promise<AudibleBook[]>;
  similar: (asin: string) => Promise<AudibleBook[]>;
  byAuthor: (name: string) => Promise<AudibleBook[]>;
  byNarrator: (name: string) => Promise<AudibleBook[]>;
  trending: () => Promise<AudibleBook[]>;
  openLibraryByAuthor: (name: string) => Promise<OpenLibraryBook[]>;
  now: number;
};

const HEARD_LOOKED_UP = 12;

const SERIES_FOLLOWED = 10;

const FINISHED_FOLLOWED = 2;

const NAMES_FOLLOWED = 2;

const AUTHORS_AT_MOST = 4;

const ON_A_SHELF = 20;

const FINISHED_WEIGHT = 3;

const ABANDONED_WEIGHT = -2;

const ABANDONED_BELOW = 0.25;

const ABANDONED_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

const GENRES_FAVOURED = 3;

const ENOUGH_IN_GENRE = 8;

/**
 * Whether a catalogue name is the same as the name a shelf is about, ignoring case and space.
 *
 * @param found - The name from the catalogue.
 * @param wanted - The name the shelf is about.
 * @returns Whether the two names are the same.
 */
const isSameName = (found: string, wanted: string): boolean =>
  found.trim().toLowerCase() === wanted.trim().toLowerCase();

/**
 * A place in a series as a number, for putting books in order; none where it has no place.
 *
 * @param position - The place, as Audible gives it.
 * @returns The number.
 */
const placeOf = (position: string | null | undefined): number =>
  position === null || position === undefined ? Number.NaN : Number(position);

/**
 * The names most listened to, by weight: an author or narrator of a finished book counts for more
 * than one somebody only started, and one of a book they gave up on early counts against. A name
 * that comes out at nothing or less is left out.
 *
 * @param heard - What was listened to, each with the names to count and how much it counts.
 * @returns The names, most listened to first.
 */
const mostHeard = (heard: readonly { names: readonly string[]; weight: number }[]): string[] => {
  const tally = new Map<string, number>();

  for (const { names, weight } of heard) {
    for (const name of names) {
      tally.set(name, (tally.get(name) ?? 0) + weight);
    }
  }

  return [...tally]
    .filter(([, weight]) => weight > 0)
    .toSorted((one, other) => other[1] - one[1])
    .map(([name]) => name);
};

/**
 * What to listen to next, worked out from what one profile has listened to, what it follows and
 * what it has said it does not want, and Audible's catalogue: the next book in each series it has
 * started or follows, those books of its series still to come out, books like the ones it finished
 * last, series like the ones it finishes, more read by its narrators and written by its authors —
 * from Open Library where Audible has nothing new — and what is popular in the genres it listens to.
 * A book given up on early counts against its author and narrator. Books already in the library are
 * left out, except the next in a series, which is marked as there to play; anything hidden is left
 * out everywhere. A shelf with nothing on it is left out.
 *
 * @param options - The library, what was listened to, the profile's wishes, and how the catalogue is read.
 * @returns The shelves, in the order they are shown.
 */
const createAudiobookDiscovery = async ({
  owned,
  listened,
  preferences,
  find,
  series,
  similar,
  byAuthor,
  byNarrator,
  trending,
  openLibraryByAuthor,
  now,
}: AudiobookDiscoveryOptions): Promise<AudiobookDiscovery> => {
  const today = new Date(now).toISOString().slice(0, 10);
  const [library, heard] = await Promise.all([owned(), listened()]);
  const ownedId = createBookMatcher(
    library.map((book) => ({ title: book.title, author: book.authors?.[0], value: book.id })),
  );
  const hiddenOf = (kind: string) =>
    new Set(
      preferences.hidden.filter((one) => one.kind === kind).map((one) => one.key.toLowerCase()),
    );
  const hiddenBooks = hiddenOf("book");
  const hiddenAuthors = hiddenOf("author");
  const hiddenNarrators = hiddenOf("narrator");
  const hiddenGenres = hiddenOf("genre");
  const isHidden = (book: AudibleBook) =>
    hiddenBooks.has(book.asin.toLowerCase()) ||
    book.authors.some((name) => hiddenAuthors.has(name.toLowerCase())) ||
    book.narrators.some((name) => hiddenNarrators.has(name.toLowerCase())) ||
    book.genres.some((name) => hiddenGenres.has(name.toLowerCase()));
  const keyOf = (book: AudibleBook) => bookKeyOf(book.title, book.authors[0]);
  const ownedOf = (book: AudibleBook) => ownedId(book.title, book.authors[0]) ?? null;
  const isOwned = (book: AudibleBook) => ownedOf(book) !== null;
  const isAbandoned = (one: BookListening) =>
    !one.isFinished &&
    one.durationSeconds > 0 &&
    one.heardSeconds / one.durationSeconds < ABANDONED_BELOW &&
    now - Date.parse(one.updatedAt) > ABANDONED_AFTER_MS;
  const recent = heard
    .toSorted((one, other) => other.updatedAt.localeCompare(one.updatedAt))
    .slice(0, HEARD_LOOKED_UP);
  const matcherOf = (listenings: readonly BookListening[]) => {
    const find = createBookMatcher(
      listenings.map((one) => ({
        title: one.book.title,
        author: one.book.authors?.[0],
        value: true,
      })),
    );

    return (book: AudibleBook) => find(book.title, book.authors[0]) === true;
  };
  const isFinished = matcherOf(heard.filter((one) => one.isFinished));
  const isHeard = matcherOf(heard);
  const isKept = matcherOf(heard.filter((one) => !isAbandoned(one)));
  const found = await Promise.all(
    recent.map(async (one) => ({
      listening: one,
      audible: await find(one.book.title, one.book.authors?.[0] ?? null),
    })),
  );

  const itemOf = (book: AudibleBook): DiscoveredAudiobook => ({
    key: book.asin,
    title: book.title,
    author: book.authors[0] ?? null,
    narrators: book.narrators,
    coverUrl: book.coverUrl,
    releaseDate: book.releaseDate,
    runtimeMinutes: book.runtimeMinutes,
    series:
      book.series === null
        ? null
        : { key: book.series.asin, name: book.series.name, position: book.series.position },
    genres: book.genres,
    bookId: ownedOf(book),
    openLibraryId: null,
  });
  const fresh = (books: readonly AudibleBook[]) => {
    const seen = new Set<string>();

    return books.filter((book) => {
      const key = keyOf(book);
      const isNew = !isOwned(book) && !isHeard(book) && !seen.has(key) && !isHidden(book);

      seen.add(key);

      return isNew;
    });
  };

  const followedSeries = preferences.follows
    .filter((one) => one.kind === "series")
    .map((one) => one.key);
  const heardSeries = found.flatMap(({ listening, audible }) =>
    audible?.series === null || audible === null || isAbandoned(listening)
      ? []
      : [audible.series.asin],
  );
  const seriesAsins = [...new Set([...followedSeries, ...heardSeries])].slice(0, SERIES_FOLLOWED);
  const everySeries = await Promise.all(seriesAsins.map((asin) => series(asin)));
  const next: AudibleBook[] = [];
  const upcoming: AudibleBook[] = [];
  const isOut = (book: AudibleBook) => book.releaseDate === null || book.releaseDate <= today;

  for (const books of everySeries) {
    const reached = Math.max(...books.filter(isKept).map((book) => placeOf(book.series?.position)));
    const after = books.find(
      (book) =>
        placeOf(book.series?.position) > reached &&
        isOut(book) &&
        !isFinished(book) &&
        !isHidden(book) &&
        Number.isInteger(placeOf(book.series?.position)),
    );

    if (after !== undefined) {
      next.push(after);
    }

    upcoming.push(...books.filter((book) => !isOut(book) && !isOwned(book) && !isHidden(book)));
  }

  const knownSeries = new Set(seriesAsins);
  const finishedSeries = everySeries.filter((books) => books.some(isFinished));
  const likeSeries = (
    await Promise.all(
      finishedSeries.map(async (books) => {
        const first = books[0];

        return first === undefined ? [] : similar(first.asin);
      }),
    )
  )
    .flat()
    .filter(
      (book) =>
        book.series !== null &&
        placeOf(book.series.position) === 1 &&
        !knownSeries.has(book.series.asin),
    );

  const lastFinished = found
    .filter(({ listening, audible }) => listening.isFinished && audible !== null)
    .slice(0, FINISHED_FOLLOWED);
  const likeFinished = await Promise.all(
    lastFinished.map(async ({ listening, audible }) => ({
      about: listening.book.title,
      books: audible === null ? [] : fresh(await similar(audible.asin)),
    })),
  );
  const weighted = found.map(({ listening, audible }) => ({
    listening,
    audible,
    weight: isAbandoned(listening) ? ABANDONED_WEIGHT : listening.isFinished ? FINISHED_WEIGHT : 1,
  }));
  const narrators = mostHeard(
    weighted.map(({ listening, audible, weight }) => ({
      names:
        (listening.book.narrators ?? []).length > 0
          ? (listening.book.narrators ?? [])
          : (audible?.narrators ?? []),
      weight,
    })),
  )
    .filter((name) => !hiddenNarrators.has(name.toLowerCase()))
    .slice(0, NAMES_FOLLOWED);
  const followedAuthors = preferences.follows
    .filter((one) => one.kind === "author")
    .map((one) => one.key);
  const authors = [
    ...new Set([
      ...followedAuthors,
      ...mostHeard(
        weighted.map(({ listening, weight }) => ({
          names: listening.book.authors?.slice(0, 1) ?? [],
          weight,
        })),
      ).slice(0, NAMES_FOLLOWED),
    ]),
  ]
    .filter((name) => !hiddenAuthors.has(name.toLowerCase()))
    .slice(0, AUTHORS_AT_MOST);
  const favouredGenres = new Set(
    mostHeard(weighted.map(({ audible, weight }) => ({ names: audible?.genres ?? [], weight })))
      .slice(0, GENRES_FAVOURED)
      .map((name) => name.toLowerCase()),
  );
  const [readBy, writtenBy, popular] = await Promise.all([
    Promise.all(
      narrators.map(async (name) => ({ about: name, books: fresh(await byNarrator(name)) })),
    ),
    Promise.all(
      authors.map(async (name) => {
        const books = fresh(
          (await byAuthor(name)).filter((book) =>
            book.authors.some((author) => isSameName(author, name)),
          ),
        );

        if (books.length > 0) {
          return { about: name, books: books.map(itemOf) };
        }

        const fallback = (await openLibraryByAuthor(name)).filter(
          (book) =>
            ownedId(book.title, book.author) === undefined &&
            isSameName(book.author ?? "", name) &&
            !hiddenBooks.has(`ol:${book.openLibraryId.toString()}`),
        );

        return {
          about: name,
          books: fallback.map((book): DiscoveredAudiobook => ({
            key: `ol:${book.openLibraryId.toString()}`,
            title: book.title,
            author: book.author,
            narrators: [],
            coverUrl: book.coverUrl,
            releaseDate: null,
            runtimeMinutes: null,
            series: null,
            genres: [],
            bookId: null,
            openLibraryId: book.openLibraryId,
          })),
        };
      }),
    ),
    trending(),
  ]);
  const popularFresh = fresh(popular);
  const popularInGenres = popularFresh.filter((book) =>
    book.genres.some((name) => favouredGenres.has(name.toLowerCase())),
  );

  const shelf = (
    kind: AudiobookShelf["kind"],
    about: string | null,
    books: readonly DiscoveredAudiobook[],
  ): AudiobookShelf[] =>
    books.length === 0 ? [] : [{ kind, about, books: books.slice(0, ON_A_SHELF) }];

  return {
    shelves: [
      ...shelf("nextInSeries", null, next.map(itemOf)),
      ...shelf(
        "upcoming",
        null,
        upcoming
          .toSorted((one, other) => (one.releaseDate ?? "").localeCompare(other.releaseDate ?? ""))
          .map(itemOf),
      ),
      ...likeFinished.flatMap(({ about, books }) =>
        shelf("becauseYouFinished", about, books.map(itemOf)),
      ),
      ...shelf("similarSeries", null, fresh(likeSeries).map(itemOf)),
      ...readBy.flatMap(({ about, books }) => shelf("narrator", about, books.map(itemOf))),
      ...writtenBy.flatMap(({ about, books }) => shelf("author", about, books)),
      ...shelf(
        "trending",
        null,
        (popularInGenres.length >= ENOUGH_IN_GENRE ? popularInGenres : popularFresh).map(itemOf),
      ),
    ],
  };
};

export { createAudiobookDiscovery };
