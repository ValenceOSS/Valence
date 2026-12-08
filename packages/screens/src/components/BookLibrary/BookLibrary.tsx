import { bookStatusOf } from '@ValenceClient/books/bookStatusOf';
import type { BookStatus } from '@ValenceClient/books/bookStatusOf';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownWideNarrow as SortIcon, Flag as StatusIcon } from '@keyline-icons/react';
import { FilterBar } from '@ValenceUI/FilterBar';
import { cn } from '@ValenceUI/cn';
import { JOINED_LOOKS } from '@ValenceUI/tokens/joinedLooks';
import { GridSizeChooser } from '@ValenceScreens/components/GridSizeChooser/GridSizeChooser';
import { readGridSize, saveGridSize } from '@ValenceScreens/library/gridSizePreference';
import { isToHear } from '@ValenceClient/books/isToHear';
import { isToRead } from '@ValenceClient/books/isToRead';
import { bookFilterGroups } from '@ValenceScreens/components/BookLibrary/bookFilterGroups';
import { booksPassing } from '@ValenceScreens/components/BookLibrary/booksPassing';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { Rail } from '@ValenceUI/Rail';
import { Skeleton } from '@ValenceUI/Skeleton';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { BookGrid } from '@ValenceScreens/components/BookLibrary/components/BookGrid/BookGrid';
import type { Book } from '@ValenceContracts/schemas/Book';
import type { BookLibraryProps } from './BookLibrary.types';
import { FormattedNumber } from '@ValenceUI/FormattedNumber';
import { say } from '@ValenceI18n/say';

const WAITING = 6;

const SORTS = ['title', 'author', 'added', 'newest'] as const;

type BookSort = (typeof SORTS)[number];

/**
 * The books in the order a sort asks for: by title or by the first author, A to Z, by when each was
 * added, newest first, or by the year each came out, newest first and the undated last.
 *
 * @param books - The books.
 * @param sort - The order.
 * @returns The books, sorted.
 */
const sortedBy = (books: readonly Book[], sort: BookSort): Book[] => {
  const byTitle = (one: Book, other: Book) => one.title.localeCompare(other.title);

  return [...books].sort((one, other) =>
    sort === 'author'
      ? (one.authors?.[0] ?? '￿').localeCompare(other.authors?.[0] ?? '￿') || byTitle(one, other)
      : sort === 'added'
        ? Date.parse(other.addedAt) - Date.parse(one.addedAt)
        : sort === 'newest'
          ? (other.year ?? -Infinity) - (one.year ?? -Infinity) || byTitle(one, other)
          : byTitle(one, other),
  );
};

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
  heading = say('screens.bookLibrary.inLibrary'),
  keeps = 'read',
  onOpen,
}: BookLibraryProps) => {
  const asked = useQuery(bookQueries.inLibrary(libraryId));
  const [sort, setSort] = useState<BookSort>('title');
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [size, setSize] = useState(readGridSize);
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
  const filterGroups = useMemo(() => bookFilterGroups(books), [books]);
  const shown = useMemo(
    () =>
      sortedBy(
        booksPassing(books, chosen).filter((book) => status === null || statusOf(book) === status),
        sort,
      ),
    [books, chosen, sort, status, statusOf],
  );
  const statusNames: Record<BookStatus, string> = {
    notStarted: say('screens.bookLibrary.notStarted'),
    inProgress: say('screens.bookLibrary.inProgress'),
    finished:
      keeps === 'heard' ? say('screens.bookDialog.finished') : say('screens.bookDialog.read'),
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
      <Rail title={title}>
        <CouldNotRead
          said={say('screens.bookRail.thatShelfCouldNotBeRead')}
          isTryingAgain={asked.isFetching}
          onTryAgain={() => {
            void asked.refetch();
          }}
        />
      </Rail>
    );
  }

  if (asked.data === undefined) {
    return (
      <Rail title={title}>
        {Array.from({ length: WAITING }, (_, at) => (
          <Skeleton key={at} className="aspect-[2/3] w-40 shrink-0" />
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
              value={books.length}
              className="text-sm font-normal text-text-muted/70"
            />
          </h2>

          <div className="flex items-center gap-3">
            {filterGroups.length === 0 ? (
              <span className="flex-1" />
            ) : (
              <FilterBar
                label={say('screens.bookLibrary.filterTheBooksInName', { name: title })}
                groups={filterGroups}
                selected={chosen}
                onChange={setChosen}
                className="flex-1"
              />
            )}

            <div className={cn(JOINED_LOOKS.track, 'shrink-0')}>
              <OptionMenu
                label={say('screens.bookLibrary.showBooksBy')}
                align="end"
                triggerShape="segment"
                trigger={
                  <>
                    <Icon of={StatusIcon} size={16} />
                    {status === null ? say('screens.bookLibrary.everyStatus') : statusNames[status]}
                  </>
                }
                groups={[
                  {
                    name: say('screens.bookLibrary.status'),
                    options: [
                      { id: EVERY_STATUS, label: say('screens.bookLibrary.everyStatus') },
                      ...BOOK_STATUSES.map((one) => ({ id: one, label: statusNames[one] })),
                    ],
                    selectedId: status ?? EVERY_STATUS,
                    onSelect: (id) => {
                      setStatus(BOOK_STATUSES.find((one) => one === id) ?? null);
                    },
                  },
                ]}
              />
            </div>

            <div className={cn(JOINED_LOOKS.track, 'shrink-0')}>
              <OptionMenu
                label={say('screens.bookLibrary.sortBooks')}
                align="end"
                triggerShape="segment"
                trigger={
                  <>
                    <Icon of={SortIcon} size={16} />
                    {sortNames[sort]}
                  </>
                }
                groups={[
                  {
                    name: say('common.order'),
                    options: SORTS.map((one) => ({ id: one, label: sortNames[one] })),
                    selectedId: sort,
                    onSelect: (id) => {
                      const picked = SORTS.find((one) => one === id);

                      if (picked !== undefined) {
                        setSort(picked);
                      }
                    },
                  },
                ]}
              />
            </div>

            <GridSizeChooser
              look="joined"
              className="shrink-0"
              value={size}
              onValueChange={(next) => {
                setSize(next);
                saveGridSize(next);
              }}
            />
          </div>
        </header>

        {shown.length === 0 ? (
          <p className="font-body text-sm text-text-muted">
            {say('screens.bookLibrary.nothingInThatGenre')}
          </p>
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
    </section>
  );
};

BookLibrary.displayName = 'BookLibrary';

export { BookLibrary };
