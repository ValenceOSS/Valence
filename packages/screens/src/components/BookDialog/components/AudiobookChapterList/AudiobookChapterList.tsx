import { describeLength } from "@ValenceClient/books/describeLength";
import { FormattedNumber } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber";
import type { AudiobookChapterListProps } from "@ValenceScreens/components/BookDialog/components/AudiobookChapterList/AudiobookChapterList.types";

/**
 * The chapters of an audiobook, numbered in order, each with how long it runs.
 *
 * @param chapters - The chapters to be heard, in order.
 */
const AudiobookChapterList = ({ chapters }: AudiobookChapterListProps) => (
  <ol className="flex flex-col divide-y divide-border">
    {chapters.map((chapter, at) => (
      <li key={chapter.key} className="flex items-baseline gap-3 py-2 text-sm">
        <span className="w-8 shrink-0 text-end tabular-nums text-muted">
          <FormattedNumber value={at + 1} />
        </span>
        <span className="min-w-0 flex-1 truncate text-text">{chapter.title}</span>
        {chapter.durationSeconds === null || chapter.durationSeconds === 0 ? null : (
          <span className="shrink-0 tabular-nums text-muted">
            {describeLength(chapter.durationSeconds)}
          </span>
        )}
      </li>
    ))}
  </ol>
);

AudiobookChapterList.displayName = "AudiobookChapterList";

export { AudiobookChapterList };
