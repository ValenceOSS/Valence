import { plainly } from "@ValenceServer/text/plainly";
import { CHAPTER_WORDS } from "@ValenceServer/chapters/CHAPTER_WORDS";
import { numberAt } from "@ValenceServer/chapters/numberAt";

const ENDS_A_NUMBER = /[.:,)–—]|\s-\s/u;

/**
 * Which chapter a title says it is: the number after the word for a chapter, or, where the title
 * names no chapter, one set apart at its start, as in “7. The Storm”.
 *
 * @param title - The title.
 * @returns The number, or nothing where it gives none.
 */
const chapterNumberIn = (title: string): number | null => {
  const words = plainly(title).split(" ");
  const at = words.findIndex((word) => CHAPTER_WORDS.has(word));

  if (at !== -1) {
    return numberAt(words.slice(at + 1))?.value ?? null;
  }

  const start = plainly(title.split(ENDS_A_NUMBER)[0] ?? "").split(" ");
  const number = numberAt(start);

  return number?.used === start.length ? number.value : null;
};

export { chapterNumberIn };
