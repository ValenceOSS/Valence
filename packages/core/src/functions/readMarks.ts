import { isWebAddress } from '@ValenceCore/functions/isWebAddress';
import type { Mark } from '@ValenceCore/functions/readMarks.types';

type Rule = {
  pattern: RegExp;
  makesLink: boolean;
  make: (found: RegExpExecArray, rules: readonly Rule[]) => Mark;
};

const TICK = '`';

const PIECE = String.raw`\\.|${TICK}[^${TICK}]+${TICK}|${TICK}(?![^${TICK}]+${TICK})`;

const SPAN = String.raw`(?:${PIECE}|[^\\${TICK}])+?`;

/**
 * A pattern for words between a pair of marks, read a piece at a time so that an escaped mark or
 * code never closes the pair early.
 *
 * @param mark - The mark on either side, as a pattern.
 * @returns The pattern.
 */
const between = (mark: string): RegExp => new RegExp(`${mark}(${SPAN})${mark}`, 'u');

/**
 * A pattern for italic words between a pair of single marks, which may neither start nor end with a
 * space nor hold the mark itself, read a piece at a time like the others.
 *
 * @param mark - The mark on either side.
 * @returns Its inside, as a pattern.
 */
const italicBetween = (mark: string): string => {
  const edge = String.raw`(?:${PIECE}|[^${mark}\s\\${TICK}])`;
  const inner = String.raw`(?:${PIECE}|[^${mark}\\${TICK}])`;

  return `(${edge}(?:${inner}*${edge})?)`;
};

const NESTED =
  (kind: 'bold' | 'italic' | 'underline' | 'strike' | 'spoiler') =>
  (found: RegExpExecArray, rules: readonly Rule[]): Mark => ({
    kind,
    marks: read(found[1] ?? '', rules),
  });

const RULES: readonly Rule[] = [
  {
    pattern: /\\([*_~|`\\[\]>-])/u,
    makesLink: false,
    make: (found) => ({ kind: 'text', text: found[1] ?? '' }),
  },
  {
    pattern: /`([^`]+)`/u,
    makesLink: false,
    make: (found) => ({ kind: 'code', text: found[1] ?? '' }),
  },
  {
    pattern: new RegExp(
      String.raw`\[((?:${PIECE}|[^\]\\${TICK}])+)\]\((https?:\/\/[^\s)]+)\)`,
      'u',
    ),
    makesLink: true,
    make: (found) =>
      isWebAddress(found[2] ?? '')
        ? { kind: 'link', href: found[2] ?? '', marks: read(found[1] ?? '', IN_A_LINK) }
        : { kind: 'text', text: found[0] },
  },
  { pattern: between(String.raw`\*\*`), makesLink: false, make: NESTED('bold') },
  { pattern: between('__'), makesLink: false, make: NESTED('underline') },
  { pattern: between('~~'), makesLink: false, make: NESTED('strike') },
  { pattern: between(String.raw`\|\|`), makesLink: false, make: NESTED('spoiler') },
  {
    pattern: new RegExp(String.raw`\*${italicBetween('*')}\*`, 'u'),
    makesLink: false,
    make: NESTED('italic'),
  },
  {
    pattern: new RegExp(String.raw`(?<![\p{L}\p{N}])_${italicBetween('_')}_(?![\p{L}\p{N}])`, 'u'),
    makesLink: false,
    make: NESTED('italic'),
  },
  {
    pattern: /https?:\/\/[^\s<]*[^\s<.,:;"')\]!?]/u,
    makesLink: true,
    make: (found) =>
      isWebAddress(found[0])
        ? { kind: 'link', href: found[0], marks: [{ kind: 'text', text: found[0] }] }
        : { kind: 'text', text: found[0] },
  },
];

const IN_A_LINK = RULES.filter((rule) => !rule.makesLink);

/**
 * Reads formatting by the rules that hold where it is written, so the words of a link make no link
 * of their own.
 *
 * @param text - What was written.
 * @param rules - The rules that hold there.
 * @returns It as runs of text, each carrying the formatting around it.
 */
const read = (text: string, rules: readonly Rule[]): Mark[] => {
  const marks: Mark[] = [];
  let rest = text;

  while (rest !== '') {
    const earliest = rules.reduce<{ rule: Rule; found: RegExpExecArray } | null>((best, rule) => {
      const found = rule.pattern.exec(rest);

      return found !== null && (best === null || found.index < best.found.index)
        ? { rule, found }
        : best;
    }, null);

    if (earliest === null) {
      marks.push({ kind: 'text', text: rest });

      break;
    }

    if (earliest.found.index > 0) {
      marks.push({ kind: 'text', text: rest.slice(0, earliest.found.index) });
    }

    marks.push(earliest.rule.make(earliest.found, rules));
    rest = rest.slice(earliest.found.index + earliest.found[0].length);
  }

  return marks.reduce<Mark[]>((joined, mark) => {
    const last = joined.at(-1);

    if (mark.kind === 'text' && last?.kind === 'text') {
      joined[joined.length - 1] = { kind: 'text', text: last.text + mark.text };
    } else {
      joined.push(mark);
    }

    return joined;
  }, []);
};

/**
 * Reads the light formatting a chat app such as Discord lets a message carry: `**bold**`,
 * `*italic*` or `_italic_`, `__underlined__`, `~~struck through~~`, `||hidden until shown||`,
 * `` `code` ``, `[words](https://…)` and bare web addresses as links, and a backslash before any of
 * those marks, or before a `>` or `-` that would start a quote or a list, to write it as it is.
 * Formatting nests, except inside code, and an escaped mark or code inside formatting never closes
 * it. A link's words make no link of their own, so it goes where it says even when its words are an
 * address. Only web addresses become links, so nothing written can run a script or open anything
 * but a page. Anything that is not formatting is kept as it was written.
 *
 * @param text - What was written.
 * @returns It as runs of text, each carrying the formatting around it.
 */
const readMarks = (text: string): Mark[] => read(text, RULES);

export { readMarks };
