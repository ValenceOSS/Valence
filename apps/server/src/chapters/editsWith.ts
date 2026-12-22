import type { SaveChapterTitles } from '@ValenceContracts/schemas/ChapterTitles';
import type { VideoChapter } from '@ValenceContracts/schemas/VideoChapter';
import type { ChapterEdits } from './KeptEditsSchema';

type ChaptersBeingEdited = {
  beneath: readonly VideoChapter[];
  shown: readonly VideoChapter[];
  lastsSeconds: number;
};

/**
 * What to keep of a change an administrator made to a title's chapters: which set they chose, and the
 * titles they typed over it. A chapter sent with no title keeps the one shown now, and one sent empty
 * goes back to the title beneath. Titles that change nothing are not kept, so the chapters go on
 * following the set beneath.
 *
 * @param chapters - The chapters being edited.
 * @param chapters.beneath - Those with nothing typed over them, under the set now chosen.
 * @param chapters.shown - Those everybody sees now, with what was typed before.
 * @param chapters.lastsSeconds - How long the audiobook, film or episode lasts.
 * @param change - The change.
 * @returns What to keep, or nothing where there is not a title for every chapter.
 */
const editsWith = (
  { beneath, shown, lastsSeconds }: ChaptersBeingEdited,
  { use, titles }: SaveChapterTitles,
): ChapterEdits | null => {
  if (titles === null) {
    return { use, edited: null };
  }

  if (titles.length !== shown.length) {
    return null;
  }

  const isSameCount = beneath.length === shown.length;
  const chapters = shown.map((chapter, at) => {
    const typed = titles[at]?.trim() ?? null;

    if (typed === null) {
      return chapter;
    }

    return {
      ...chapter,
      title: typed !== '' ? typed : ((isSameCount ? beneath[at] : chapter)?.title ?? null),
    };
  });

  return isSameCount && chapters.every((chapter, at) => chapter.title === beneath[at]?.title)
    ? { use, edited: null }
    : { use, edited: { lastsSeconds, chapters } };
};

export { editsWith };
