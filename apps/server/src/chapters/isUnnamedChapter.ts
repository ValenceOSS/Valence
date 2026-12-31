import { plainly } from "@ValenceServer/text/plainly";
import { CHAPTER_WORDS } from "@ValenceServer/chapters/CHAPTER_WORDS";
import { numberAt } from "@ValenceServer/chapters/numberAt";

const SAYS_NOTHING: ReadonlySet<string> = new Set([
  ...CHAPTER_WORDS,
  "track",
  "part",
  "pt",
  "disc",
  "disk",
  "cd",
  "file",
  "section",
  "of",
  "unabridged",
]);

const NUMBERED_WORD = /^(?:ch|chap|track|part|pt|disc|disk|cd|file)?\d+$/u;

/**
 * Whether a chapter's title says no more than which one it is, such as “Chapter 7”, “Track 03” or
 * the book's own name and a number, so that a found title would tell somebody more.
 *
 * @param title - The chapter's title.
 * @param bookNames - What the book it is in is called, and the series it belongs to.
 * @returns Whether it goes without a name of its own.
 */
const isUnnamedChapter = (title: string | null, bookNames: readonly string[]): boolean => {
  const said = bookNames
    .map(plainly)
    .filter((name) => name !== "")
    .toSorted((one, other) => other.length - one.length)
    .reduce(
      (left, name) => left.replaceAll(` ${name} `, " "),
      ` ${plainly((title ?? "").replaceAll(/[()[\]]/gu, " "))} `,
    );
  let words = said.split(" ").filter((word) => word !== "");

  while (words[0] !== undefined) {
    const used =
      SAYS_NOTHING.has(words[0]) || NUMBERED_WORD.test(words[0]) ? 1 : numberAt(words)?.used;

    if (used === undefined) {
      return false;
    }

    words = words.slice(used);
  }

  return true;
};

export { isUnnamedChapter };
