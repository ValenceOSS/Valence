import { bookStatusOf } from '@ValenceClient/books/bookStatusOf';
import { seriesAuthors } from '@ValenceClient/books/seriesAuthors';
import type { BookStatus } from '@ValenceClient/books/bookStatusOf';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownWideNarrow as SortIcon, Flag as StatusIcon } from '@keyline-icons/react';
import { GridSizeChooser } from '@ValenceScreens/components/GridSizeChooser/GridSizeChooser';
import { readGridSize, saveGridSize } from '@ValenceScreens/library/gridSizePreference';
import { isToHear } from '@ValenceClient/books/isToHear';
import { isToRead } from '@ValenceClient/books/isToRead';
import { bookFilterGroups } from '@ValenceScreens/components/BookLibrary/bookFilterGroups';
import { booksPassing } from '@ValenceScreens/components/BookLibrary/booksPassing';
import { AppliedFilters } from '@ValenceLabs/core/components/AppliedFilters/AppliedFilters';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { DropdownGroup } from '@ValenceLabs/core/components/DropdownGroup/DropdownGroup';
import { DropdownRadioGroup } from '@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup';
import { DropdownRadioItem } from '@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { FilterMenu } from '@ValenceLabs/core/components/FilterMenu/FilterMenu';
import { FormattedNumber } from '@ValenceLabs/core/components/FormattedNumber/FormattedNumber';
import { Rail } from '@ValenceLabs/core/components/Rail/Rail';
import { Skeleton } from '@ValenceLabs/core/components/Skeleton/Skeleton';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { BookGrid } from '@ValenceScreens/components/BookLibrary/components/BookGrid/BookGrid';
import { SeriesGrid } from '@ValenceScreens/components/BookLibrary/components/SeriesGrid/SeriesGrid';
import { SeriesDialog } from '@ValenceScreens/components/SeriesDialog/SeriesDialog';
import { seriesIn } from '@ValenceClient/books/seriesIn';
import { seriesKeyOf } from '@ValenceClient/books/seriesKeyOf';
import type { BookSeries } from '@ValenceClient/books/gatherSeries';
import { useBooksView } from '@ValenceScreens/books/useBooksView';
import { usePlace } from '@ValenceScreens/navigation/usePlace';
import type { Book } from '@ValenceContracts/schemas/Book';
import type { BookLibraryProps } from './BookLibrary.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const WAITING = 6;

const SORTS = ['title', 'author', 'added', 'newest'] as const;

type BookSort = (typeof SORTS)[number];

type SortFacts = { title: string; author: string | null; added: number; year: number | null };

const IN_ORDER = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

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
    facts.get(thing) ?? { title: '', author: null, added: 0, year: null };
  const byTitle = (one: SortFacts, other: SortFacts) => IN_ORDER.compare(one.title, other.title);

  return [...things].sort((left, right) => {
    const one = of(left);
    const other = of(right);

    return sort === 'author'
      ? (one.author ?? '\uffff').localeCompare(other.author ?? '\uffff') || byTitle(one, other)
      : sort === 'added'
        ? other.added - one.added
        : sort === 'newest'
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

const EVERY_STATUS = 'every';

const BOOK_STATUSES: readonly BookStatus[] = [
  'notStarted',
  'inProgress',
  'finished',
  'didNotFinish',
];

/**
 * One library of books, every book in it as a grid that can be put in order by title, author, when
 * it was added or when it came out, narrowed by genre, author, decade, format and series with the
 * same bar of filters the films have, and drawn at the size chosen.
 *
 * Where any of its books are in a series, it can be looked at series by series instead: a card for
 * each series its books are in, sorted and narrowed by the same choices, a series showing whole
 * where any of its books pass them. Switching to it lets go of any filter it does not offer, which
 * would otherwise narrow the series with no way to see or clear it. A series opens onto its books in the order they are read. It stands aside
 * while one of them is open and comes back once that book is closed, so going from one book of a
 * series to the next is a step back rather than a search.
 *
 * @param libraryId - The library.
 * @param title - What the library is called.
 * @param heading - What to head the grid with, beside how many books it holds: the library's name
 *   where there are several, or that these are the books in the library.
 * @param keeps - Whether it shows the books to read or the books to hear.
 * @param onOpen - Told which book somebody wants to read.
 */
const BookLibrary = ({
  libraryId,
  title,
  heading = say('screens.askableDialog.describeCatalogueCard.inLibrary'),
  keeps = 'read',
  onOpen,
}: BookLibraryProps) => {
  const asked = useQuery(bookQueries.inLibrary(libraryId));
  const [sort, setSort] = useState<BookSort>('title');
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [size, setSize] = useState(readGridSize);
  const [chosenView, setView] = useBooksView();
  const [openSeriesKey, setOpenSeriesKey] = useState<string | null>(null);
  const { place } = usePlace();
  const books = useMemo(
    () => (asked.data ?? []).filter(keeps === 'heard' ? isToHear : isToRead),
    [asked.data, keeps],
  );
  const [status, setStatus] = useState<BookStatus | null>(null);
  const standings = useQuery(bookQueries.standings());
  const heard = useQuery({ ...bookQueries.listening(), enabled: keeps === 'heard' });
  const read = useQuery({ ...bookQueries.reading(), enabled: keeps !== 'heard' });
  const statusOf = useMemo(() => {
    const standingOf = new Map((standings.data ?? []).map((one) => [one.bookId, one] as const));
    const placeOf = new Map(
      [...(heard.data ?? []), ...(read.data ?? [])].map((one) => [one.book.id, one] as const),
    );

    return (book: Book) => bookStatusOf(standingOf.get(book.id), placeOf.get(book.id));
  }, [standings.data, heard.data, read.data]);
  const inASeries = useMemo(
    () => books.filter((book) => seriesKeyOf(book.series?.name) !== null),
    [books],
  );
  const everySeries = useMemo(() => seriesIn(inASeries), [inASeries]);
  const openSeries = everySeries.find((one) => seriesKeyOf(one.name) === openSeriesKey) ?? null;
  const view = inASeries.length === 0 ? 'books' : chosenView;
  const filterGroups = useMemo(
    () => bookFilterGroups(view === 'series' ? inASeries : books),
    [books, inASeries, view],
  );
  const passing = useMemo(
    () =>
      booksPassing(view === 'series' ? inASeries : books, chosen).filter(
        (book) => status === null || statusOf(book) === status,
      ),
    [books, inASeries, view, chosen, status, statusOf],
  );
  const shown = useMemo(() => sortedBy(passing, sort, bookFacts), [passing, sort]);
  const series = useMemo(() => {
    if (view !== 'series') {
      return [];
    }

    const passes = new Set(passing.map((book) => book.id));

    return sortedBy(
      everySeries.filter((one) => one.books.some((book) => passes.has(book.id))),
      sort,
      seriesFacts,
    );
  }, [view, passing, everySeries, sort]);
  const statusNames: Record<BookStatus, string> = {
    notStarted: say('screens.smartRules.notStarted'),
    inProgress: say('common.inProgress'),
    finished: keeps === 'heard' ? say('common.finished') : say('common.read'),
    didNotFinish: say('screens.bookDialog.didNotFinish'),
  };
  const sortNames: Record<BookSort, string> = {
    title: say('common.title'),
    author: say('screens.bookLibrary.author'),
    added: say('common.recentlyAdded'),
    newest: say('screens.bookLibrary.byNewest'),
  };

  if (asked.isError) {
    return (
      <Rail title={title} cards="poster">
        <ErrorState
          size="compact"
          title={say('screens.bookRail.thatShelfCouldNotBeRead')}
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
    <section aria-label={title} className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <header className="flex flex-col gap-3">
          <h2 className="flex items-baseline gap-2 text-lg font-semibold tracking-tight text-text">
            {heading}
            <FormattedNumber
              value={view === 'series' ? everySeries.length : books.length}
              className="text-sm font-normal text-muted"
            />
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {inASeries.length === 0 ? null : (
              <ToggleGroup
                label={say('screens.bookLibrary.showBooksOrSeries')}
                size="sm"
                className="shrink-0"
                value={view}
                onValueChange={(id) => {
                  if (id === 'series') {
                    const offered = new Set(
                      bookFilterGroups(inASeries).flatMap((group) =>
                        group.options.map((option) => option.id),
                      ),
                    );

                    setChosen((was) => new Set([...was].filter((one) => offered.has(one))));
                  }

                  setView(id === 'series' ? 'series' : 'books');
                }}
              >
                <Toggle value="books">{say('common.books')}</Toggle>
                <Toggle value="series">{say('common.bookSeries')}</Toggle>
              </ToggleGroup>
            )}

            <span className="flex-1" />

            <Button
              variant="ghost"
              size="sm"
              icon={StatusIcon}
              morph={false}
              tooltip={false}
              pressed={status !== null}
              aria-label={say('screens.bookLibrary.showBooksBy')}
            >
              {status === null ? say('screens.bookLibrary.everyStatus') : statusNames[status]}
              <ButtonMenu align="end">
                <DropdownGroup label={say('common.status')}>
                  <DropdownRadioGroup
                    value={status ?? EVERY_STATUS}
                    onValueChange={(id: string) => {
                      setStatus(BOOK_STATUSES.find((one) => one === id) ?? null);
                    }}
                  >
                    <DropdownRadioItem value={EVERY_STATUS}>
                      {say('screens.bookLibrary.everyStatus')}
                    </DropdownRadioItem>
                    {BOOK_STATUSES.map((one) => (
                      <DropdownRadioItem key={one} value={one}>
                        {statusNames[one]}
                      </DropdownRadioItem>
                    ))}
                  </DropdownRadioGroup>
                </DropdownGroup>
              </ButtonMenu>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              icon={SortIcon}
              morph={false}
              tooltip={false}
              aria-label={say('screens.bookLibrary.sortBooks')}
            >
              {sortNames[sort]}
              <ButtonMenu align="end">
                <DropdownGroup label={say('common.order')}>
                  <DropdownRadioGroup
                    value={sort}
                    onValueChange={(id: string) => {
                      const picked = SORTS.find((one) => one === id);

                      if (picked !== undefined) {
                        setSort(picked);
                      }
                    }}
                  >
                    {SORTS.map((one) => (
                      <DropdownRadioItem key={one} value={one}>
                        {sortNames[one]}
                      </DropdownRadioItem>
                    ))}
                  </DropdownRadioGroup>
                </DropdownGroup>
              </ButtonMenu>
            </Button>

            <FilterMenu
              label={say('screens.bookLibrary.filterTheBooksInName', { name: title })}
              size="sm"
              showsWords
              filtersLabel={say('common.filters')}
              clearLabel={say('ui.filterMenu.clearFilters')}
              countLabel={(count) => sayCount('common.countFiltersOn', count)}
              groups={filterGroups}
              selected={chosen}
              onChange={setChosen}
            />

            <GridSizeChooser
              className="shrink-0"
              value={size}
              onValueChange={(next) => {
                setSize(next);
                saveGridSize(next);
              }}
            />
          </div>

          <AppliedFilters
            groups={filterGroups}
            selected={chosen}
            onRemove={(id) => {
              setChosen((was) => new Set([...was].filter((one) => one !== id)));
            }}
            onClear={() => {
              setChosen(new Set());
            }}
            label={say('ui.appliedFilters.appliedFilters')}
            removeLabel={(said) => say('ui.appliedFilters.removeSaid', { said })}
            clearLabel={say('common.clearAll')}
          />
        </header>

        {view === 'series' ? (
          series.length === 0 ? (
            <p className="text-sm text-muted">
              {say('screens.bookLibrary.noSeriesMatchThoseFilters')}
            </p>
          ) : (
            <SeriesGrid
              series={series}
              label={say('screens.bookLibrary.everySeries')}
              onOpen={(one) => {
                setOpenSeriesKey(seriesKeyOf(one.name));
              }}
              size={size}
              isHeard={keeps === 'heard'}
            />
          )
        ) : shown.length === 0 ? (
          <p className="text-sm text-muted">{say('screens.bookLibrary.nothingInThatGenre')}</p>
        ) : (
          <BookGrid
            books={shown}
            label={say('phone.theLibrary.theBooks.everyBook')}
            onOpen={onOpen}
            size={size}
            isHeard={keeps === 'heard'}
          />
        )}
      </div>

      <SeriesDialog
        series={openSeries}
        isOpen={openSeries !== null && place.book === null}
        isHeard={keeps === 'heard'}
        onClose={() => {
          setOpenSeriesKey(null);
        }}
        onOpen={onOpen}
      />
    </section>
  );
};

BookLibrary.displayName = 'BookLibrary';

export { BookLibrary };
