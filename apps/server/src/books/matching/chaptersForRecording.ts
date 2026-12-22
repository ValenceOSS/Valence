import { lastsAsLong } from '@ValenceServer/chapters/lastsAsLong';
import type { AudiobookCatalogue } from './AudiobookCatalogue';
import type { AudiobookFound } from './AudiobookFound';
import type { BookMatchSubject } from './BookMatchSubject';
import type { MatchedChapter } from './MatchedChapter';

/**
 * The chapters a recording can give an audiobook: those Audnexus keeps for its ASIN, where the
 * recording lasts as long as the files, since chapter times from another edition would land in the
 * wrong places.
 *
 * @param catalogue - The catalogues.
 * @param subject - The audiobook.
 * @param found - The recording.
 * @returns The chapters, or nothing.
 */
const chaptersForRecording = async (
  catalogue: AudiobookCatalogue,
  subject: BookMatchSubject,
  found: AudiobookFound,
): Promise<MatchedChapter[] | null> => {
  if (found.asin === null || subject.seconds === null) {
    return null;
  }

  const read = await catalogue.chapters(found.asin);

  return read !== null && lastsAsLong(subject.seconds, read.runtimeSeconds ?? found.runtimeSeconds)
    ? read.chapters
    : null;
};

export { chaptersForRecording };
