import { isAudiobookFormat } from '@ValenceContracts/schemas/Book';
import type { BookChapter } from '@ValenceContracts/schemas/Book';

type AudiobookChapter = { key: string; title: string; durationSeconds: number | null };

/**
 * The chapters of an audiobook as a listener knows them: the chapters marked inside each file where
 * it has them, and otherwise each file as a chapter of its own, in order, with how long each runs.
 *
 * @param chapters - The book's chapters, of every format.
 * @returns Its chapters to be heard, in order.
 */
const audiobookChaptersOf = (chapters: readonly BookChapter[]): AudiobookChapter[] =>
  [...chapters]
    .filter((chapter) => isAudiobookFormat(chapter.format))
    .sort((one, other) => one.number - other.number)
    .flatMap((file) =>
      file.marks !== undefined && file.marks.length > 0
        ? file.marks.map((mark, at) => ({
            key: `${file.id}:${at.toString()}`,
            title: mark.title,
            durationSeconds: Math.max(0, mark.endSeconds - mark.startSeconds),
          }))
        : [{ key: file.id, title: file.title, durationSeconds: file.durationSeconds ?? null }],
    );

export type { AudiobookChapter };

export { audiobookChaptersOf };
