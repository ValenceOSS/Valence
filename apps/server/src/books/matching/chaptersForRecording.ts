import { lastsAsLong } from "@ValenceServer/chapters/lastsAsLong";
import type { AudiobookCatalogue } from "@ValenceServer/books/matching/AudiobookCatalogue";
import type { AudiobookFound } from "@ValenceServer/books/matching/AudiobookFound";
import type { BookMatchSubject } from "@ValenceServer/books/matching/BookMatchSubject";
import type { MatchedChapter } from "@ValenceServer/books/matching/MatchedChapter";
import type { RecordingChapters } from "@ValenceServer/books/matching/RecordingChapters";
import { snapToOwnChapters } from "@ValenceServer/books/matching/snapToOwnChapters";
import { titlesOnOwnChapters } from "@ValenceServer/books/matching/titlesOnOwnChapters";
import { withoutBranding } from "@ValenceServer/books/matching/withoutBranding";

const SAME_COPY_WITHIN_SECONDS = 15;

/**
 * How long a recording lasts, by its length or else by where its last chapter ends.
 *
 * @param recording - The recording.
 * @returns Its length in seconds.
 */
const lengthOf = (recording: RecordingChapters): number =>
  recording.runtimeSeconds ?? recording.chapters.at(-1)?.endSeconds ?? 0;

/**
 * The chapters a recording can give an audiobook: those Audnexus keeps for its ASIN, with or without
 * Audible's own opening and closing words, whichever lasts closest to the files. Where the files mark
 * the same chapters they keep their own times and take only the titles. Otherwise the recording's
 * times are used, and only where it lasts almost exactly as long, since those of another copy would
 * land in the wrong places.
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
  const { seconds, chapters: own } = subject;

  if (found.asin === null || seconds === null) {
    return null;
  }

  const sold = await catalogue.chapters(found.asin);

  if (sold === null) {
    return null;
  }

  const bare = withoutBranding(sold);
  const read =
    Math.abs(lengthOf(bare) - seconds) < Math.abs(lengthOf(sold) - seconds) ? bare : sold;
  const lasts = lengthOf(read);

  if (!lastsAsLong(seconds, lasts)) {
    return null;
  }

  return (
    titlesOnOwnChapters(own, seconds, read.chapters, lasts) ??
    (Math.abs(lasts - seconds) <= SAME_COPY_WITHIN_SECONDS
      ? snapToOwnChapters(own, seconds, read.chapters)
      : null)
  );
};

export { chaptersForRecording };
