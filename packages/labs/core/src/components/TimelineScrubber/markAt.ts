import type { ScrubMark } from './TimelineScrubber.types';

/** The month a point along the timeline falls in. */
const markAt = (marks: readonly ScrubMark[], at: number): ScrubMark | undefined =>
  marks.findLast((mark) => mark.at <= at + 0.0001) ?? marks[0];

export { markAt };
