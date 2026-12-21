import type { ScrubMark } from './TimelineScrubber.types';

/** The first mark of each year, for the labels down the timeline. */
const yearsOf = (marks: readonly ScrubMark[]): ScrubMark[] =>
  marks.filter((mark, n) => n === 0 || marks[n - 1]!.year !== mark.year);

export { yearsOf };
