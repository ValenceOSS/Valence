import { isUnnamedChapter } from "@ValenceServer/chapters/isUnnamedChapter";

/**
 * Whether a title's chapters are worth keeping as they are: at least half of them have a name of
 * their own.
 *
 * @param chapters - The chapters.
 * @param bookNames - What the book they are in is called, and the series it belongs to.
 * @returns Whether they are named.
 */
const areChaptersNamed = (
  chapters: readonly { title: string | null }[],
  bookNames: readonly string[],
): boolean =>
  chapters.length > 0 &&
  chapters.filter((chapter) => !isUnnamedChapter(chapter.title, bookNames)).length * 2 >=
    chapters.length;

export { areChaptersNamed };
