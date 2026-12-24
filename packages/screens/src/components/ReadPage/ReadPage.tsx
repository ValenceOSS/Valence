import { useCallback, useMemo, useState } from 'react';
import { isAudiobookFormat } from '@ValenceContracts/schemas/Book';
import { useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { saveReadingProgress } from '@ValenceClient/books/fetchBooks';
import { whereToOpen } from '@ValenceClient/books/whereToOpen';
import { useNowReading } from '@ValenceClient/books/useNowReading';
import { useBookmarks } from '@ValenceClient/books/useBookmarks';
import { describeBookmark } from '@ValenceClient/books/describeBookmark';
import { ReaderBookmarks } from '@ValenceScreens/components/ReaderBookmarks/ReaderBookmarks';
import { PageReader } from '@ValenceScreens/components/PageReader/PageReader';
import { TextReader } from '@ValenceScreens/components/TextReader/TextReader';
import { say } from '@ValenceI18n/say';
import type { Bookmark } from '@ValenceContracts/schemas/Book';
import type { BookmarkPlace } from '@ValenceClient/books/useBookmarks';

const BOOKMARK_PICTURE_WIDTH = 120;

/**
 * Reading one book.
 *
 * Which chapter opens is where somebody left off, and where in it is the page they were on. A shelf
 * somebody returns to should carry on rather than start again, and the alternative — always opening
 * at chapter one, page one — makes a thirty-eight volume series unusable after the first evening.
 * Where they left off is read afresh each time the book opens, never taken from what was read
 * earlier in the session, which a book closed a minute ago would open at instead. Where it cannot be
 * read, that is said rather than the book opening at the start and saving that over their place.
 *
 * A book whose text reflows opens in the text reader, at the fraction of the way through it somebody
 * had reached; one of fixed pages opens in the page reader.
 *
 * The reader is given the chapter as its key, so moving to another chapter is a new reader rather
 * than the same one told to move. A reader that kept its place across that would open the next
 * chapter on page ninety. Going to a bookmark is the same: a new reader, opened where it points.
 *
 * The book's bookmarks are kept here, for every chapter, and listed in the reader's side panel.
 */
const ReadPage = () => {
  const { bookId } = useParams({ strict: false });
  const go = useNavigate();
  const id = bookId ?? '';

  const asked = useQuery(bookQueries.one(id));
  const read = useQuery({ ...bookQueries.progress(id), refetchOnMount: 'always' });
  const isPlaceKnown = read.data !== undefined && read.isFetchedAfterMount;
  const { chapter: fromTheAddress } = useSearch({ strict: false });
  const [chosen, setChosen] = useState<string | null>(fromTheAddress ?? null);
  const [jump, setJump] = useState<{ to: Bookmark; arrival: number } | null>(null);

  const chapters = useMemo(
    () => (asked.data?.chapters ?? []).filter((chapter) => !isAudiobookFormat(chapter.format)),
    [asked.data],
  );
  const opening = whereToOpen(chapters, read.data ?? [], chosen);
  const jumped = jump !== null && jump.to.chapterId === opening.chapterId ? jump.to : null;
  const { chapterId } = opening;
  const startAtPage = jumped?.pageNumber ?? opening.startAtPage;
  const startAtFraction = jumped?.fraction ?? opening.startAtFraction;
  const chapterIds = useMemo(
    () =>
      [...chapters].sort((one, other) => one.number - other.number).map((chapter) => chapter.id),
    [chapters],
  );
  const { bookmarks, add, remove } = useBookmarks(id, chapterIds);

  const changeChapter = useCallback((to: string) => {
    setJump(null);
    setChosen(to);
  }, []);

  const isReading =
    asked.data !== undefined && asked.data !== null && isPlaceKnown && chapterId !== '';
  const tellReading = useNowReading(isReading ? id : null);

  const remember = useCallback(
    (page: number, isFinished: boolean) => {
      void saveReadingProgress(id, chapterId, { pageNumber: page }, isFinished);
      tellReading({ fraction: null, pageNumber: page });
    },
    [chapterId, id, tellReading],
  );

  const rememberFraction = useCallback(
    (fraction: number, isFinished: boolean) => {
      void saveReadingProgress(id, chapterId, { fraction }, isFinished);
      tellReading({ fraction, pageNumber: null });
    },
    [chapterId, id, tellReading],
  );

  const marks = {
    here: bookmarks.filter((bookmark) => bookmark.chapterId === chapterId),
    list: (
      <ReaderBookmarks
        bookmarks={bookmarks.map((bookmark) =>
          describeBookmark(bookmark, chapters, BOOKMARK_PICTURE_WIDTH),
        )}
        onOpen={(bookmarkId) => {
          const to = bookmarks.find((bookmark) => bookmark.id === bookmarkId);

          if (to !== undefined) {
            setChosen(to.chapterId);
            setJump((was) => ({ to, arrival: (was?.arrival ?? 0) + 1 }));
          }
        }}
        onRemove={(bookmarkId) => {
          remove([bookmarkId]);
        }}
      />
    ),
    onMark: (place: Omit<BookmarkPlace, 'chapterId'>) => {
      add({ ...place, chapterId });
    },
    onUnmark: remove,
  };
  const readerKey = `${chapterId}:${(jumped === null ? 0 : (jump?.arrival ?? 0)).toString()}`;

  const close = useCallback(() => {
    void go({ to: '/read' });
  }, [go]);

  if (asked.isError || read.isError || (read.isPaused && !read.isFetchedAfterMount)) {
    return (
      <ErrorState
        size="page"
        title={say('common.thatBookCouldNotBeRead')}
        tryingAgain={asked.isFetching || read.isFetching}
        onTryAgain={() => {
          void asked.refetch();
          void read.refetch();
        }}
      />
    );
  }

  if (asked.data === undefined || asked.data === null || !isPlaceKnown) {
    return (
      <div className="flex h-dvh items-center justify-center bg-void">
        <Spinner label={say('common.openingTheBook')} />
      </div>
    );
  }

  if (chapterId === '') {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-2 bg-void text-center">
        <p className="text-lg font-medium text-mist">
          {say('screens.readPage.nothingInThisBookYet')}
        </p>
        <p className="text-sm text-mist/70">
          {say('screens.readPage.scanningTheLibraryAgainMayFind')}
        </p>
      </div>
    );
  }

  if (asked.data.book.layout === 'reflow') {
    return (
      <TextReader
        key={readerKey}
        book={asked.data.book}
        chapterId={chapterId}
        startAt={startAtFraction}
        onPlaceChange={rememberFraction}
        onClose={close}
        marks={marks}
      />
    );
  }

  return (
    <PageReader
      key={readerKey}
      book={asked.data.book}
      chapters={chapters}
      chapterId={chapterId}
      startAtPage={startAtPage}
      onChapterChange={changeChapter}
      onPageChange={remember}
      onClose={close}
      marks={marks}
    />
  );
};

ReadPage.displayName = 'ReadPage';

export { ReadPage };
