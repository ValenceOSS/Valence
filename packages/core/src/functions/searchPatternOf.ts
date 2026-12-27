import { foldForSearch } from '@ValenceCore/functions/foldForSearch';
import { lettersFoldingTo } from '@ValenceCore/functions/lettersFoldingTo';

type SearchPattern = { whole: string; starts: string; startsAWord: string; holds: string };

const MARKS =
  '!"#$%()*+,./:;<=>?@_{|}~\\\\\\[\\]\\^\\-¡¿«»·•†‡§©®™‐‑‒–—―−“”„‟‹›…‧・、。「」『』【】！？：；～（），．－\'‘’‚‛′`´ʼʻ＇\u0300-\u036f';

const MOST_LETTERS = 64;

const APOSTROPHES = /['‘’‚‛′`´ʼʻ＇]/gu;

const MARK = `[${MARKS}]`;

const GAP = `[\\s${MARKS}]`;

const ONLY_MARKS = new RegExp(`^[\\s&${MARKS}]*$`, 'u');

const PIECES = new RegExp(`(${GAP}+)`, 'u');

/**
 * A pattern for one word typed, letting each letter be written in either case and with any accent,
 * and letting punctuation stand between them.
 *
 * @param word - The word, folded.
 * @returns The pattern.
 */
const patternOfWord = (word: string): string => {
  const letters = [...word];
  const parts: string[] = [];

  for (let at = 0; at < letters.length; at += 1) {
    const one = (letter: string) =>
      `[${[...new Set([letter, ...[letter.toUpperCase()].filter((upper) => [...upper].length === 1), ...lettersFoldingTo(letter)])].join('')}]`;
    const letter = letters[at] ?? '';
    const next = letters[at + 1] ?? '';
    const joined = next === '' ? '' : lettersFoldingTo(`${letter}${next}`);

    if (joined === '') {
      parts.push(one(letter));
    } else {
      parts.push(`(?:${one(letter)}${MARK}*${one(next)}|[${joined}])`);
      at += 1;
    }
  }

  return parts.join(`${MARK}*`);
};

/**
 * What was typed as regular expressions that find it in a name whatever the case, accents or
 * punctuation of either: "mr example" finds "Mr. Éxample", "spiderman" and "spider man" both find
 * "Spider-Man", and "and" finds "&". They are written so that JavaScript, Postgres, MySQL and
 * MariaDB all read them the same way. Only the first letters of a very long search count, since
 * MariaDB refuses a pattern as long as the rest would make it.
 *
 * @param search - What was typed.
 * @returns A pattern each for a name that is what was typed, one that starts with it, one with a
 *   word that starts with it and one that holds it anywhere, or null where nothing but punctuation
 *   was typed.
 */
const searchPatternOf = (search: string): SearchPattern | null => {
  if (ONLY_MARKS.test(search)) {
    return null;
  }

  const pieces = [...foldForSearch(search.trim().replace(APOSTROPHES, '').replaceAll('&', ' and '))]
    .slice(0, MOST_LETTERS)
    .join('')

    .split(PIECES)
    .filter((piece) => piece !== '');
  const isGap = (piece: string | undefined) => piece !== undefined && PIECES.test(piece);
  const first = pieces.findIndex((piece) => !isGap(piece));

  if (first === -1) {
    return null;
  }

  const said = pieces.slice(first, isGap(pieces.at(-1)) ? -1 : undefined);
  const holds = said
    .map((piece, at) =>
      piece === 'and'
        ? `(?:${patternOfWord(piece)}|&)`
        : !isGap(piece)
          ? patternOfWord(piece)
          : /\s/u.test(piece) && said[at - 1] !== 'and' && said[at + 1] !== 'and'
            ? `${GAP}+`
            : `${GAP}*`,
    )
    .join('');

  return {
    whole: `^${GAP}*${holds}${GAP}*$`,
    starts: `^${GAP}*${holds}`,
    startsAWord: `${GAP}${holds}`,
    holds,
  };
};

export type { SearchPattern };

export { searchPatternOf };
