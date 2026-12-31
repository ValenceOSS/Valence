import { plainly } from "@ValenceServer/text/plainly";
import { CHAPTER_WORDS } from "@ValenceServer/chapters/CHAPTER_WORDS";
import { numberAt } from "@ValenceServer/chapters/numberAt";

const NAMES_ITSELF: ReadonlySet<string> = new Set([
  "prologue",
  "epilogue",
  "introduction",
  "foreword",
  "afterword",
  "preface",
  "interlude",
  "prolog",
  "epilog",
]);

const MOST_SENTENCES_IN = 4;

const MOST_TITLE_WORDS = 10;

const SHORT_WORD = 3;

/**
 * Whether some words read as a title rather than as the story starting: short, and with every word
 * of any length capitalised.
 *
 * @param words - The words, as they were written down.
 * @returns Whether they read as a title.
 */
const readsAsATitle = (words: readonly string[]): boolean =>
  words.length > 0 &&
  words.length <= MOST_TITLE_WORDS &&
  /^[\p{Lu}\p{N}“"'‘]/u.test(words[0] ?? "") &&
  words.every((word) => word.length <= SHORT_WORD || /^[^\p{L}]*[\p{Lu}\p{N}]/u.test(word));

/**
 * Takes the punctuation a sentence ends or a title starts with away.
 *
 * @param text - The words.
 * @returns Them alone.
 */
const bare = (text: string): string => text.replace(/^[\s.,:;–—-]+|[\s.,:;–—-]+$/gu, "");

/**
 * The parts of a word joined by a hyphen, such as “twenty-one”, and none for punctuation alone.
 *
 * @param word - The word, in small letters and without punctuation.
 * @returns Its parts.
 */
const partsOf = (word: string): string[] => word.split(" ").filter((part) => part !== "");

/**
 * Finds the chapter's title in what a narrator says as it begins, such as “Chapter seven. The
 * Storm.”, answering “Chapter 7: The Storm”. What follows the number counts as a title only when it
 * reads as one, since most chapters go straight on into the story.
 *
 * @param heard - What was heard, as it was written down.
 * @returns The title, or nothing where none was spoken.
 */
const titleHeardIn = (heard: string): string | null => {
  const sentences = heard
    .replace(/\s+/gu, " ")
    .trim()
    .split(/(?<=[.!?:])\s+/u)
    .slice(0, MOST_SENTENCES_IN + 1);

  for (const [at, sentence] of sentences.slice(0, MOST_SENTENCES_IN).entries()) {
    const written = sentence.split(" ");
    const words = written.map((word) => plainly(word));
    const first = words[0] ?? "";
    const next = bare(sentences[at + 1] ?? "");
    const name = bare(written[0] ?? "");
    const label = `${name.charAt(0).toUpperCase()}${name.slice(1).toLowerCase()}`;

    if (NAMES_ITSELF.has(first) && words.length === 1) {
      return readsAsATitle(next.split(" ")) ? `${label}: ${next}` : label;
    }

    const number = CHAPTER_WORDS.has(first) ? numberAt(words.slice(1).flatMap(partsOf)) : null;

    if (number === null) {
      continue;
    }

    const numbered = `${label} ${number.value.toString()}`;
    const taken = words
      .slice(1)
      .reduce(
        (held, word) =>
          held.left <= 0 ? held : { left: held.left - partsOf(word).length, words: held.words + 1 },
        { left: number.used, words: 1 },
      ).words;
    const rest = bare(written.slice(taken).join(" "));
    const isSetApart = /[,:;–—-]$/u.test(written[taken - 1] ?? "");

    if (rest !== "") {
      const following = rest.split(" ");

      return readsAsATitle(following) ||
        (isSetApart && /^\P{L}*\p{Lu}/u.test(rest) && following.length <= MOST_TITLE_WORDS)
        ? `${numbered}: ${rest}`
        : numbered;
    }

    return next !== "" && readsAsATitle(next.split(" ")) ? `${numbered}: ${next}` : numbered;
  }

  return null;
};

export { titleHeardIn };
