import type { ScrubMark } from '@ValenceLabs/core/components/TimelineScrubber/TimelineScrubber.types';
import type { PhotoGridEntry } from './PhotoGrid.types';

/** Where each month starts as a share of how far the grid scrolls, for the timeline beside it. */
const scrubMarksOf = (entries: readonly PhotoGridEntry[], viewport = 0): ScrubMark[] => {
  const total = Math.max(entries.reduce((sum, entry) => sum + entry.size, 0) - viewport, 0);
  const marks: ScrubMark[] = [];
  let top = 0;
  for (const entry of entries) {
    const label = `${entry.group.month} ${entry.group.year}`;
    if (entry.kind === 'head' && marks.at(-1)?.label !== label)
      marks.push({ label, year: entry.group.year, at: total === 0 ? 0 : Math.min(top / total, 1) });
    top += entry.size;
  }
  return marks;
};

export { scrubMarksOf };
