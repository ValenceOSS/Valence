import type { Mark } from '@ValenceCore/functions/readMarks.types';

type Rule = {
  pattern: RegExp;
  make: (found: RegExpExecArray) => Mark;
};

/**
 * Whether an address is a page on the web, judged by parsing it as a browser would rather than by
 * its look, so nothing that merely starts like one — and nothing a browser would run as a script —
 * is ever made a link.
 *
 * @param address - The address.
 * @returns Whether it is an http or https address.
 */
const isWebAddress = (address: string): boolean => {
  try {
    const { protocol } = new URL(address);

    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
};

const NESTED =
  (kind: 'bold' | 'italic' | 'underline' | 'strike' | 'spoiler') =>
  (found: RegExpExecArray): Mark => ({ kind, marks: readMarks(found[1] ?? '') });

const RULES: readonly Rule[] = [
  { pattern: /\\([*_~|`\\[\]])/u, make: (found) => ({ kind: 'text', text: found[1] ?? '' }) },
  { pattern: /`([^`]+)`/u, make: (found) => ({ kind: 'code', text: found[1] ?? '' }) },
  {
    pattern: /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/u,
    make: (found) =>
      isWebAddress(found[2] ?? '')
        ? { kind: 'link', href: found[2] ?? '', marks: readMarks(found[1] ?? '') }
        : { kind: 'text', text: found[0] },
  },
  { pattern: /\*\*(.+?)\*\*/u, make: NESTED('bold') },
  { pattern: /__(.+?)__/u, make: NESTED('underline') },
  { pattern: /~~(.+?)~~/u, make: NESTED('strike') },
  { pattern: /\|\|(.+?)\|\|/u, make: NESTED('spoiler') },
  { pattern: /\*([^*\s](?:[^*]*[^*\s])?)\*/u, make: NESTED('italic') },
  {
    pattern: /(?<![\p{L}\p{N}])_([^_\s](?:[^_]*[^_\s])?)_(?![\p{L}\p{N}])/u,
    make: NESTED('italic'),
  },
  {
    pattern: /https?:\/\/[^\s<]*[^\s<.,:;"')\]!?]/u,
    make: (found) =>
      isWebAddress(found[0])
        ? { kind: 'link', href: found[0], marks: [{ kind: 'text', text: found[0] }] }
        : { kind: 'text', text: found[0] },
  },
];

/**
 * Reads the light formatting a chat app such as Discord lets a message carry: `**bold**`,
 * `*italic*` or `_italic_`, `__underlined__`, `~~struck through~~`, `||hidden until shown||`,
 * `` `code` ``, `[words](https://…)` and bare web addresses as links, and a backslash before any of
 * those marks to write it as it is. Formatting nests, except inside code. Only web addresses become
 * links, so nothing written can run a script or open anything but a page. Anything that is not
 * formatting is kept as it was written.
 *
 * @param text - What was written.
 * @returns It as runs of text, each carrying the formatting around it.
 */
const readMarks = (text: string): Mark[] => {
  const marks: Mark[] = [];
  let rest = text;

  while (rest !== '') {
    const earliest = RULES.reduce<{ rule: Rule; found: RegExpExecArray } | null>((best, rule) => {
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

    marks.push(earliest.rule.make(earliest.found));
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

export { readMarks };
