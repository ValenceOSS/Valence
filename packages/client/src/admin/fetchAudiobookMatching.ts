import { sendToServer } from '@ValenceClient/admin/sendToServer';
import { sendCorrection } from '@ValenceClient/admin/sendCorrection';
import {
  AudiobookMatchListSchema,
  AudiobookMatchPreviewSchema,
  AutoMatchOutcomeSchema,
} from '@ValenceContracts/schemas/AudiobookMatch';
import type {
  ApplyAudiobookMatch,
  AudiobookSource,
} from '@ValenceContracts/schemas/AudiobookMatch';

type AudiobookSearch = {
  source?: AudiobookSource;
  keywords?: string;
};

/**
 * Looks for the recordings an audiobook could be, in the catalogue named or every one set up: by an
 * ASIN or a link to one where that is all that is typed, by the words typed otherwise, and by the
 * book's own title and author where nothing is.
 *
 * @param bookId - The audiobook.
 * @param search - Where and what to look for.
 * @returns The recordings, best fit first, with how long the book's files last, or why not.
 */
const searchAudiobookMatches = (bookId: string, search: AudiobookSearch = {}) => {
  const path = `/api/admin/books/${bookId}/audiobook-matches`;
  const query = new URLSearchParams(
    Object.entries(search).filter(([, value]) => value.trim() !== ''),
  ).toString();

  return sendToServer(
    query === '' ? path : `${path}?${query}`,
    { method: 'GET' },
    AudiobookMatchListSchema,
  );
};

/**
 * Compares an audiobook with a recording field by field.
 *
 * @param bookId - The audiobook.
 * @param source - The catalogue the recording is from.
 * @param matchId - The recording.
 * @returns The comparison, or why not.
 */
const previewAudiobookMatch = (bookId: string, source: AudiobookSource, matchId: string) =>
  sendToServer(
    `/api/admin/books/${bookId}/audiobook-matches/${source}/${encodeURIComponent(matchId)}`,
    { method: 'GET' },
    AudiobookMatchPreviewSchema,
  );

/**
 * Takes the fields chosen from a recording, keeping them over later scans.
 *
 * @param bookId - The audiobook.
 * @param choice - The recording, the fields, whether to lock them, and whose cover to take.
 * @returns Nothing where it was matched, or why it was not.
 */
const applyAudiobookMatch = (bookId: string, choice: ApplyAudiobookMatch): Promise<string | null> =>
  sendCorrection(`/api/admin/books/${bookId}/audiobook-match`, 'POST', choice);

/**
 * Matches an audiobook where one recording clearly fits it, or marks it for review.
 *
 * @param bookId - The audiobook.
 * @returns How it went, or why it could not be tried.
 */
const autoMatchAudiobook = (bookId: string) =>
  sendToServer(
    `/api/admin/books/${bookId}/audiobook-match/auto`,
    { method: 'POST' },
    AutoMatchOutcomeSchema,
  );

export type { AudiobookSearch };

export { applyAudiobookMatch, autoMatchAudiobook, previewAudiobookMatch, searchAudiobookMatches };
