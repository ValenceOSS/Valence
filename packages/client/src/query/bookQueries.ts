import { fetchBookStandings } from '@ValenceClient/books/fetchBookStandings';
import { fetchAudiobookDiscovery } from '@ValenceClient/books/fetchAudiobookDiscovery';
import { fetchAudiobookPreferences } from '@ValenceClient/books/fetchAudiobookPreferences';
import { fetchBookDetails } from '@ValenceClient/books/fetchBookDetails';
import type { BookDetailsAsk } from '@ValenceClient/books/fetchBookDetails';
import { queryOptions } from '@tanstack/react-query';
import {
  fetchBook,
  fetchBookContents,
  fetchBookDocument,
  fetchBooks,
  fetchReading,
  fetchReadingProgress,
  findBooks,
} from '@ValenceClient/books/fetchBooks';
import { fetchListening, fetchListeningProgress } from '@ValenceClient/books/fetchListening';
import { fetchBookmarks } from '@ValenceClient/books/fetchBookmarks';

const BOOKS = ['books'] as const;

/**
 * The books on a shelf.
 *
 * @param libraryId - Which shelf.
 * @returns The query.
 */
const inLibrary = (libraryId: string) =>
  queryOptions({
    queryKey: [...BOOKS, 'library', libraryId],
    queryFn: () => fetchBooks(libraryId),
  });

/**
 * One book and its chapters.
 *
 * @param bookId - The book.
 * @returns The query.
 */
const one = (bookId: string) =>
  queryOptions({
    queryKey: [...BOOKS, 'one', bookId],
    queryFn: () => fetchBook(bookId),
  });

/**
 * Where this profile is up to in a book.
 *
 * @param bookId - The book.
 * @returns The query.
 */
const progress = (bookId: string) =>
  queryOptions({
    queryKey: [...BOOKS, 'progress', bookId],
    queryFn: () => fetchReadingProgress(bookId),
  });

/**
 * The places this profile has marked in a book.
 *
 * @param bookId - The book.
 * @returns The query.
 */
const bookmarks = (bookId: string) =>
  queryOptions({
    queryKey: [...BOOKS, 'bookmarks', bookId],
    queryFn: () => fetchBookmarks(bookId),
  });

/**
 * How a book that reflows is divided. A file does not change while it is being read, so this is
 * kept for as long as the page is open.
 *
 * @param bookId - The book.
 * @param chapterId - The file it is in.
 * @returns The query.
 */
const contents = (bookId: string, chapterId: string) =>
  queryOptions({
    queryKey: [...BOOKS, 'contents', bookId, chapterId],
    queryFn: () => fetchBookContents(bookId, chapterId),
    staleTime: Infinity,
  });

/**
 * One part of a book that reflows, kept for as long as the page is open for the same reason.
 *
 * @param bookId - The book.
 * @param chapterId - The file it is in.
 * @param part - Which part.
 * @returns The query.
 */
const document = (bookId: string, chapterId: string, part: number) =>
  queryOptions({
    queryKey: [...BOOKS, 'document', bookId, chapterId, part],
    queryFn: () => fetchBookDocument(bookId, chapterId, part),
    staleTime: Infinity,
  });

/**
 * Books found across every library, by some words or by id. Ids are sorted into the key so the same
 * set asked for in another order is the same question.
 *
 * @param query - What to look for.
 * @returns The query.
 */
const find = (query: { search?: string; ids?: readonly string[] }) =>
  queryOptions({
    queryKey: [
      ...BOOKS,
      'find',
      query.search ?? null,
      query.ids === undefined ? null : [...query.ids].sort().join(','),
    ],
    queryFn: () => findBooks(query),
    enabled: query.ids === undefined || query.ids.length > 0,
  });

/**
 * What this profile has been reading, a book at a time.
 *
 * @returns The query.
 */
const reading = () =>
  queryOptions({
    queryKey: [...BOOKS, 'reading'],
    queryFn: () => fetchReading(),
  });

/**
 * The audiobooks the watching profile is partway through.
 *
 * @returns The query.
 */
const listening = () =>
  queryOptions({
    queryKey: [...BOOKS, 'listening'],
    queryFn: () => fetchListening(),
  });

/**
 * Where the watching profile has got to in one audiobook.
 *
 * @param bookId - The book.
 * @returns The query.
 */
const listeningPlace = (bookId: string) =>
  queryOptions({
    queryKey: [...BOOKS, 'listeningPlace', bookId],
    queryFn: () => fetchListeningProgress(bookId),
  });

const DISCOVERY_KEPT_MS = 30 * 60_000;

/**
 * The audiobooks to listen to next, worked out from what this profile has listened to.
 *
 * @returns The query.
 */
const discover = () =>
  queryOptions({
    queryKey: [...BOOKS, 'discover'],
    queryFn: fetchAudiobookDiscovery,
    staleTime: DISCOVERY_KEPT_MS,
  });

/**
 * The series and authors this profile follows, and what it does not want suggested.
 *
 * @returns The query.
 */
const discoverPreferences = () =>
  queryOptions({
    queryKey: [...BOOKS, 'discover', 'preferences'],
    queryFn: fetchAudiobookPreferences,
  });

/**
 * What is known of a book — its author, rating and the books like it — kept an hour, since it
 * changes slowly.
 *
 * @param ask - The book, by its id or its title.
 * @param isEnabled - Whether to ask at all.
 * @returns The query.
 */
const details = (ask: BookDetailsAsk | null, isEnabled = true) =>
  queryOptions({
    queryKey: [...BOOKS, 'details', ask],
    queryFn: () => (ask === null ? Promise.resolve(null) : fetchBookDetails(ask)),
    enabled: ask !== null && isEnabled,
    staleTime: 3_600_000,
  });

/**
 * Where the watching profile has left its books: finished, put aside for later, or out of the rows.
 *
 * @returns The query.
 */
const standings = () =>
  queryOptions({
    queryKey: [...BOOKS, 'standings'],
    queryFn: () => fetchBookStandings(),
  });

const bookQueries = {
  standings,
  inLibrary,
  details,
  one,
  progress,
  bookmarks,
  contents,
  document,
  find,
  reading,
  listening,
  listeningPlace,
  discover,
  discoverPreferences,
  key: BOOKS,
};

export { bookQueries };
