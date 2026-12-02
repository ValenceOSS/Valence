import { searchSayingWhy } from '@ValenceClient/admin/searchSayingWhy';
import { BookMatchListSchema } from '@ValenceContracts/schemas/BookMatch';
import { MusicMatchListSchema } from '@ValenceClient/admin/MusicMatchListSchema';
import { sendCorrection } from '@ValenceClient/admin/sendCorrection';
import type { BookMatch } from '@ValenceContracts/schemas/BookMatch';
import type { MusicCatalogueHit } from '@ValenceContracts/schemas/MediaRequest';

/**
 * Searches Open Library for what a book in the library really is.
 *
 * @param query - What to search for.
 * @returns What was found, or why it could not be searched.
 */
const searchBookMatches = (query: string): Promise<BookMatch[] | { problem: string }> =>
  searchSayingWhy(
    `/api/admin/books/matches?${new URLSearchParams({ q: query }).toString()}`,
    BookMatchListSchema,
  );

/**
 * Says which Open Library work a book really is.
 *
 * @param bookId - The book.
 * @param openLibraryId - The work.
 * @returns Nothing where it was corrected, or why it was not.
 */
const correctBook = (bookId: string, openLibraryId: number): Promise<string | null> =>
  sendCorrection(`/api/admin/books/${bookId}/match`, 'POST', { openLibraryId });

/**
 * Goes back to what a book's own file says it is, from the next scan.
 *
 * @param bookId - The book.
 * @returns Nothing where it was forgotten, or why it was not.
 */
const forgetBookCorrection = (bookId: string): Promise<string | null> =>
  sendCorrection(`/api/admin/books/${bookId}/match`, 'DELETE');

/**
 * Searches MusicBrainz for what record an album in the library really is.
 *
 * @param query - What to search for.
 * @returns What was found, or why it could not be searched.
 */
const searchAlbumMatches = (query: string): Promise<MusicCatalogueHit[] | { problem: string }> =>
  searchSayingWhy(
    `/api/admin/music/albums/matches?${new URLSearchParams({ q: query }).toString()}`,
    MusicMatchListSchema,
  );

/**
 * Says which record an album really is, which takes that record's cover.
 *
 * @param albumId - The album.
 * @param chosen - The record chosen.
 * @returns Nothing where it was corrected, or why it was not.
 */
const correctAlbum = (albumId: string, chosen: MusicCatalogueHit): Promise<string | null> =>
  sendCorrection(`/api/admin/music/albums/${albumId}/match`, 'POST', {
    releaseGroupId: chosen.musicBrainzId,
    title: chosen.title,
    artist: chosen.artist,
  });

/**
 * Goes back to what an album's own files say, from the next scan.
 *
 * @param albumId - The album.
 * @returns Nothing where it was forgotten, or why it was not.
 */
const forgetAlbumCorrection = (albumId: string): Promise<string | null> =>
  sendCorrection(`/api/admin/music/albums/${albumId}/match`, 'DELETE');

export {
  correctAlbum,
  correctBook,
  forgetAlbumCorrection,
  forgetBookCorrection,
  searchAlbumMatches,
  searchBookMatches,
};
