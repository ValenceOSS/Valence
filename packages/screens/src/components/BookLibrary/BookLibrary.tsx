import { bookStatusOf } from "@ValenceClient/books/bookStatusOf";
import { seriesAuthors } from "@ValenceClient/books/seriesAuthors";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { isToHear } from "@ValenceClient/books/isToHear";
import { isToRead } from "@ValenceClient/books/isToRead";
import { booksPassing } from "@ValenceScreens/components/BookLibrary/booksPassing";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { FormattedNumber } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber";
import { Rail } from "@ValenceLabs/core/components/Rail/Rail";
import { Skeleton } from "@ValenceLabs/core/components/Skeleton/Skeleton";
import { bookQueries } from "@ValenceClient/query/bookQueries";
import { BookGrid } from "@ValenceScreens/components/BookLibrary/components/BookGrid/BookGrid";
import { SeriesRail } from "@ValenceScreens/components/BookLibrary/components/SeriesRail/SeriesRail";
import { SeriesDialog } from "@ValenceScreens/components/SeriesDialog/SeriesDialog";
import { seriesIn } from "@ValenceClient/books/seriesIn";
import { seriesKeyOf } from "@ValenceClient/books/seriesKeyOf";
import type { BookSeries } from "@ValenceClient/books/gatherSeries";
import type { BookSort } from "@ValenceScreens/books/BOOK_SORTS";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import type { Book } from "@ValenceContracts/schemas/Book";
import type { BookLibraryProps } from "@ValenceScreens/components/BookLibrary/BookLibrary.types";
import { t } from "@ValenceI18n/t";

const WAITING = 6;

type SortFacts = { title: string; author: string | null; added: number; year: number | null };

const IN_ORDER = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/**
 * Things in the order a sort asks for: by title or by the first author, A to Z, by when each was
 * added, newest first, or by the year each came out, newest first and the undated last.
 *
 * @param things - The books or series.
 * @param sort - The order.
 * @param factsOf - What each is sorted by.
 * @returns The things, sorted.
 */
const sortedBy = <Thing,>(
  things: readonly Thing[],
  sort: BookSort,
  factsOf: (thing: Thing) => SortFacts,
): Thing[] => {
  const facts = new Map(things.map((thing) => [thing, factsOf(thing)] as const));
  const of = (thing: Thing): SortFacts =>
    facts.get(thing) ?? { title: "", author: null, added: 0, year: null };
  const byTitle = (one: SortFacts, other: SortFacts) => IN_ORDER.compare(one.title, other.title);

  return [...things].sort((left, right) => {
    const one = of(left);
    const other = of(right);

    return sort === "author"
      ? (one.author ?? "\uffff").localeCompare(other.author ?? "\uffff") || byTitle(one, other)
      : sort === "added"
        ? other.added - one.added
        : sort === "newest"
          ? (other.year ?? -Infinity) - (one.year ?? -Infinity) || byTitle(one, other)
          : byTitle(one, other);
  });
};

/**
 * What a book is sorted by.
 *
 * @param book - The book.
 * @returns Its title, first author, when it was added and the year it came out.
 */
const bookFacts = (book: Book): SortFacts => ({
  title: book.title,
  author: book.authors?.[0] ?? null,
  added: Date.parse(book.addedAt),
  year: book.year,
});

/**
 * What a series is sorted by: its name, its first book's first author, when its latest book was
 * added and the year its newest book came out.
 *
 * @param series - The series.
 * @returns Those facts.
 */
const seriesFacts = (series: BookSeries): SortFacts => ({
  title: series.name,
  author: seriesAuthors(series)[0] ?? null,
  added: Math.max(0, ...series.books.map((book) => Date.parse(book.addedAt))),
  year: series.books.reduce<number | null>(
    (newest, book) => (book.year === null ? newest : Math.max(newest ?? book.year, book.year)),
    null,
  ),
});

/**
 * One library of books under a page's choices of order, filters, stage and card size: the series
 * its books are in as a row above, the way the films page sets its collections above its films, and
 * every book in it as a grid beneath. A series shows where any of its books pass the choices, and
 * opens onto its books in the order they are read. It stands aside while one of them is open and
 * comes back once that book is closed, so going from one book of a series to the next is a step back
 * rather than a search.
 *
 * @param libraryId - The library.
 * @param title - What the library is called.
 * @param heading - What to head it with, where the page holds several libraries.
 * @param keeps - Whether it shows the books to read or the books to hear.
 * @param arrangement - The page's choices of order, filters, stage and card size.
 * @param onOpen - Told which book somebody wants to read.
 */
const BookLibrary = ({
  libraryId,
  title,
  heading,
  keeps = "read",
  arrangement,
  onOpen,
}: BookLibraryProps) => {
  const asked = useQuery(bookQueries.inLibrary(libraryId));
  const [openSeriesKey, setOpenSeriesKey] = useState<string | null>(null);
  const { place } = usePlace();
  const { sort, chosen, status, size } = arrangement;
  const books = useMemo(
    () => (asked.data ?? []).filter(keeps === "heard" ? isToHear : isToRead),
    [asked.data, keeps],
  );
  const standings = useQuery(bookQueries.standings());
  const heard = useQuery({ ...bookQueries.listening(), enabled: keeps === "heard" });
  const read = useQuery({ ...bookQueries.reading(), enabled: keeps !== "heard" });
  const statusOf = useMemo(() => {
    const standingOf = new Map((standings.data ?? []).map((one) => [one.bookId, one] as const));
    const placeOf = new Map(
      [...(heard.data ?? []), ...(read.data ?? [])].map((one) => [one.book.id, one] as const),
    );

    return (book: Book) => bookStatusOf(standingOf.get(book.id), placeOf.get(book.id));
  }, [standings.data, heard.data, read.data]);
  const everySeries = useMemo(
    () => seriesIn(books.filter((book) => seriesKeyOf(book.series?.name) !== null)),
    [books],
  );
  const openSeries = everySeries.find((one) => seriesKeyOf(one.name) === openSeriesKey) ?? null;
  const passing = useMemo(
    () =>
      booksPassing(books, chosen).filter((book) => status === null || statusOf(book) === status),
    [books, chosen, status, statusOf],
  );
  const shown = useMemo(() => sortedBy(passing, sort, bookFacts), [passing, sort]);
  const series = useMemo(() => {
    const passes = new Set(passing.map((book) => book.id));

    return sortedBy(
      everySeries.filter((one) => one.books.some((book) => passes.has(book.id))),
      sort,
      seriesFacts,
    );
  }, [passing, everySeries, sort]);

  if (asked.isError) {
    return (
      <Rail title={title} cards="poster">
        <ErrorState
          size="compact"
          title={t("screens.bookRail.thatShelfCouldNotBeRead")}
          tryingAgain={asked.isFetching}
          onTryAgain={() => {
            void asked.refetch();
          }}
        />
      </Rail>
    );
  }

  if (asked.data === undefined) {
    return (
      <Rail title={title} cards="poster">
        {Array.from({ length: WAITING }, (_, at) => (
          <Skeleton key={at} shape="card" className="aspect-[2/3] w-full" />
        ))}
      </Rail>
    );
  }

  if (books.length === 0) {
    return null;
  }

  return (
    <section aria-label={title} className="flex flex-col gap-6">
      {heading === undefined ? null : (
        <h2 className="flex items-baseline gap-2 text-lg font-semibold tracking-tight text-text">
          {heading}
          <FormattedNumber value={books.length} className="text-sm font-normal text-muted" />
        </h2>
      )}

      <SeriesRail
        series={series}
        isHeard={keeps === "heard"}
        className="-mx-[var(--rail-lane)]"
        onOpen={(one) => {
          setOpenSeriesKey(seriesKeyOf(one.name));
        }}
      />

      {shown.length === 0 ? (
        <p className="text-sm text-muted">{t("screens.bookLibrary.nothingInThatGenre")}</p>
      ) : (
        <BookGrid
          books={shown}
          label={t("phone.theLibrary.theBooks.everyBook")}
          onOpen={onOpen}
          size={size}
          isHeard={keeps === "heard"}
        />
      )}

      <SeriesDialog
        series={openSeries}
        isOpen={openSeries !== null && place.book === null}
        isHeard={keeps === "heard"}
        onClose={() => {
          setOpenSeriesKey(null);
        }}
        onOpen={onOpen}
      />
    </section>
  );
};

BookLibrary.displayName = "BookLibrary";

export { BookLibrary };
