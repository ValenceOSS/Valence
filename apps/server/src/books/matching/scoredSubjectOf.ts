import type { BookMatchSubject } from './BookMatchSubject';
import type { MatchSubject } from './scoreAudiobookMatch';

/**
 * The audiobook on the shelf as a match is scored against it.
 *
 * @param subject - The audiobook.
 * @returns What a score needs of it.
 */
const scoredSubjectOf = (subject: BookMatchSubject): MatchSubject => ({
  title: subject.book.title,
  authors: subject.book.authors ?? [],
  narrators: subject.book.narrators ?? [],
  seconds: subject.seconds,
  asin: subject.asin,
});

export { scoredSubjectOf };
