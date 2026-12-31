import { plainly } from "@ValenceServer/text/plainly";
import { areChaptersNamed } from "@ValenceServer/chapters/areChaptersNamed";
import { CHAPTER_WORDS } from "@ValenceServer/chapters/CHAPTER_WORDS";
import { chapterNumberIn } from "@ValenceServer/chapters/chapterNumberIn";
import { isUnnamedChapter } from "@ValenceServer/chapters/isUnnamedChapter";

const NOT_READ_ALOUD =
  /^(?:cover|(?:half )?title(?: page)?|copyright.*|(?:table of )?contents|dedication|epigraph|also by.*|other books.*|books by.*|about the (?:author|publisher|translator).*|acknowledge?ments?|newsletter.*|praise(?: for.*)?|index|notes|endnotes|footnotes|bibliography|glossary|landmarks|back cover|front matter|back matter)$/u;

/**
 * Whether a chapter's title calls it a chapter, so that its number is the chapter's rather than a
 * track's or a disc's.
 *
 * @param title - The title.
 * @returns Whether it does.
 */
const saysChapter = (title: string): boolean =>
  plainly(title)
    .split(" ")
    .some((word) => CHAPTER_WORDS.has(word));

/**
 * Gives an audiobook's chapters the titles in the contents of the same book as text. The pages nobody
 * reads aloud are left out first. Where the text then has as many chapters as the audio, one is taken
 * for each in order, unless their numbers disagree; otherwise each numbered chapter takes the title
 * with its number, where at least half of them find one and no number is given twice. The contents are read whole and then one depth at a time, since a book in
 * parts lists the parts among its chapters.
 *
 * @param entries - The text's contents, in order.
 * @param current - What the audio calls its chapters now, in order.
 * @param bookNames - What the book is called, and the series it belongs to.
 * @returns A title for each chapter of the audio, or nothing where the two do not line up.
 */
const titlesFromContents = (
  entries: readonly { title: string; depth: number }[],
  current: readonly string[],
  bookNames: readonly string[],
): string[] | null => {
  const read = entries.filter(
    ({ title }) => title.trim() !== "" && !NOT_READ_ALOUD.test(plainly(title)),
  );
  const depths = [...new Set(read.map((entry) => entry.depth))].toSorted((one, two) => one - two);
  const readings = [read, ...depths.map((depth) => read.filter((entry) => entry.depth === depth))]
    .map((reading) => reading.map((entry) => entry.title.trim()))
    .filter((titles) =>
      areChaptersNamed(
        titles.map((title) => ({ title })),
        bookNames,
      ),
    );

  if (current.length < 2) {
    return null;
  }

  const numbers = current.map((title) => (saysChapter(title) ? chapterNumberIn(title) : null));
  const isOutOfStep = (titles: readonly string[]) =>
    titles.some((title, at) => {
      const number = chapterNumberIn(title);

      return number !== null && (numbers[at] ?? number) !== number;
    });
  const oneEach = readings.find(
    (titles) => titles.length === current.length && !isOutOfStep(titles),
  );

  if (oneEach !== undefined) {
    return oneEach;
  }

  const said = numbers.filter((number) => number !== null);

  if (new Set(said).size !== said.length) {
    return null;
  }

  for (const titles of readings) {
    const numbered = titles.flatMap((title) => {
      const number = chapterNumberIn(title);

      return number === null ? [] : [{ number, title }];
    });
    const byNumber = new Map(numbered.map(({ number, title }) => [number, title]));

    if (byNumber.size !== numbered.length) {
      continue;
    }

    const named = current.map((title, at) => {
      const number = numbers[at] ?? null;

      return number !== null && isUnnamedChapter(title, bookNames)
        ? (byNumber.get(number) ?? null)
        : null;
    });

    if (named.filter((title) => title !== null).length * 2 >= current.length) {
      return named.map((title, at) => title ?? current[at] ?? "");
    }
  }

  return null;
};

export { titlesFromContents };
