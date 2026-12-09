import { flattenMarks } from '@ValenceCore/functions/flattenMarks';
import { isWebAddress } from '@ValenceCore/functions/isWebAddress';
import { readMarks } from '@ValenceCore/functions/readMarks';
import type { Mark, MarkRun, MarkStyle } from '@ValenceCore/functions/readMarks.types';

type Paired = 'bold' | 'underline' | 'strike' | 'spoiler';

type Wrapping = 'link' | MarkStyle;

const PAIRS: Readonly<Record<Paired, string>> = {
  bold: '**',
  underline: '__',
  strike: '~~',
  spoiler: '||',
};

const ORDERS: readonly (readonly Wrapping[])[] = [
  ['link', 'bold', 'underline', 'strike', 'spoiler', 'italic', 'code'],
  ['link', 'italic', 'bold', 'underline', 'strike', 'spoiler', 'code'],
  ['link', 'spoiler', 'strike', 'underline', 'bold', 'italic', 'code'],
  ['link', 'italic', 'spoiler', 'strike', 'underline', 'bold', 'code'],
];

const ADDRESS = /https?:\/\/[^\s<]*[^\s<.,:;"')\]!?]/gu;

const ESCAPABLE = /[\\*_~|`[\]]/gu;

const WORDISH = /[\p{L}\p{N}_]/u;

const TICK = '`';

/**
 * Whether a run wears a style.
 *
 * @param run - The run.
 * @param style - The style.
 * @returns Whether it does.
 */
const wears = (run: MarkRun, style: MarkStyle): boolean => run.styles.includes(style);

/**
 * A run without one style.
 *
 * @param run - The run.
 * @param style - The style to take off.
 * @returns The run without it.
 */
const without = (run: MarkRun, style: MarkStyle): MarkRun => ({
  ...run,
  styles: run.styles.filter((worn) => worn !== style),
});

/**
 * Words as written, with every mark in them escaped so it is read as itself, and any web address
 * outside a link left bare, since a reader makes a link of one there however it is written.
 *
 * @param text - The words.
 * @param isInLink - Whether they are a link's words, where a reader makes no link of an address.
 * @returns Them written.
 */
const writeText = (text: string, isInLink: boolean): string => {
  if (isInLink) {
    return text.replace(ESCAPABLE, (mark) => `\\${mark}`);
  }

  let written = '';
  let from = 0;

  for (const found of text.matchAll(ADDRESS)) {
    written += text.slice(from, found.index).replace(ESCAPABLE, (mark) => `\\${mark}`);
    written += found[0];
    from = found.index + found[0].length;
  }

  return written + text.slice(from).replace(ESCAPABLE, (mark) => `\\${mark}`);
};

/**
 * Runs made ready to be written: links that are not web pages let go, spaces of every kind and
 * closing brackets in an address spelled out so it stays one, code that holds a backtick left as
 * words, bare web addresses made the links a reader would make of them, and the spaces at either end
 * of every italic run left upright, since an italic mark may neither open nor close on a space.
 *
 * @param runs - The runs.
 * @returns Them, ready.
 */
const tidy = (runs: readonly MarkRun[]): MarkRun[] => {
  const linked = runs
    .filter((run) => run.text !== '')
    .flatMap((run): MarkRun[] => {
      const href =
        run.href?.replace(/\s/gu, (space) => encodeURIComponent(space)).replaceAll(')', '%29') ??
        null;
      const kept = {
        ...(run.text.includes(TICK) ? without(run, 'code') : run),
        href: href !== null && isWebAddress(href) ? href : null,
      };

      if (kept.href !== null || wears(kept, 'code')) {
        return [kept];
      }

      const pieces: MarkRun[] = [];
      let from = 0;

      for (const found of kept.text.matchAll(ADDRESS)) {
        if (isWebAddress(found[0])) {
          pieces.push({ ...kept, text: kept.text.slice(from, found.index) });
          pieces.push({ ...kept, text: found[0], href: found[0] });
          from = found.index + found[0].length;
        }
      }

      return [...pieces, { ...kept, text: kept.text.slice(from) }].filter(
        (piece) => piece.text !== '',
      );
    });

  return linked.flatMap((run): MarkRun[] => {
    if (!wears(run, 'italic') || wears(run, 'code')) {
      return [run];
    }

    const leading = /^\s*/u.exec(run.text)?.[0] ?? '';
    const rest = run.text.slice(leading.length);
    const trailing = /\s*$/u.exec(rest)?.[0] ?? '';
    const middle = rest.slice(0, rest.length - trailing.length);

    return [
      { ...without(run, 'italic'), text: leading },
      { ...run, text: middle },
      { ...without(run, 'italic'), text: trailing },
    ].filter((piece) => piece.text !== '');
  });
};

/**
 * Nests runs into formatting, wrapping the longest stretches first in the order given, so each
 * style is opened as few times as it can be.
 *
 * @param runs - The runs.
 * @param order - The formatting, outermost first.
 * @returns The formatting, nested.
 */
const nest = (runs: readonly MarkRun[], order: readonly Wrapping[]): Mark[] => {
  const [outer, ...inner] = order;

  if (outer === undefined) {
    return runs.map((run) => ({ kind: 'text', text: run.text }));
  }

  const keyOf = (run: MarkRun): string | null =>
    outer === 'link' ? run.href : wears(run, outer) ? outer : null;
  const stretches: MarkRun[][] = [];

  for (const run of runs) {
    const last = stretches.at(-1);
    const first = last?.[0];

    if (last !== undefined && first !== undefined && keyOf(first) === keyOf(run)) {
      last.push(run);
    } else {
      stretches.push([run]);
    }
  }

  return stretches.flatMap((stretch): Mark[] => {
    const first = stretch[0];
    const key = first === undefined ? null : keyOf(first);

    if (key === null) {
      return nest(stretch, inner);
    }

    if (outer === 'code') {
      return [{ kind: 'code', text: stretch.map((run) => run.text).join('') }];
    }

    if (outer === 'link') {
      return [{ kind: 'link', href: key, marks: nest(stretch, inner) }];
    }

    return [{ kind: outer, marks: nest(stretch, inner) }];
  });
};

/**
 * The last character a piece of formatting is written with, as near as can be told before it is,
 * which is all an italic mark after it needs to know.
 *
 * @param mark - The formatting.
 * @param isInLink - Whether it is inside a link's words.
 * @returns Its last character.
 */
const lastOf = (mark: Mark, isInLink: boolean): string => {
  switch (mark.kind) {
    case 'text':
      return Array.from(writeText(mark.text, isInLink)).at(-1) ?? '';
    case 'code':
      return TICK;
    case 'italic':
      return '*';
    case 'link':
      return ')';
    case 'bold':
    case 'underline':
    case 'strike':
    case 'spoiler':
      return PAIRS[mark.kind].slice(-1);
  }
};

/**
 * Formatting written out, last first so each piece knows what follows it.
 *
 * @param marks - The formatting.
 * @param before - The character just before it.
 * @param after - The character just after it.
 * @param isInLink - Whether it is inside a link's words.
 * @returns It written.
 */
const write = (
  marks: readonly Mark[],
  before: string,
  after: string,
  isInLink: boolean,
): string => {
  let written = '';
  let next = after;

  for (let at = marks.length - 1; at >= 0; at -= 1) {
    const mark = marks[at];
    const left = marks[at - 1];

    if (mark !== undefined) {
      const piece = writeOne(
        mark,
        left === undefined ? before : lastOf(left, isInLink),
        next,
        isInLink,
      );

      written = piece + written;
      next = Array.from(piece)[0] ?? next;
    }
  }

  return written;
};

/**
 * One piece of formatting written out, choosing whichever italic mark its neighbours leave
 * unambiguous, and a bare address only where nothing after it could be read as part of it.
 *
 * @param mark - The formatting.
 * @param before - The character just before it.
 * @param after - The character just after it.
 * @param isInLink - Whether it is inside a link's words.
 * @returns It written.
 */
const writeOne = (mark: Mark, before: string, after: string, isInLink: boolean): string => {
  switch (mark.kind) {
    case 'text':
      return writeText(mark.text, isInLink);
    case 'code':
      return `${TICK}${mark.text}${TICK}`;
    case 'link': {
      const [only] = mark.marks;
      const isBare =
        mark.marks.length === 1 &&
        only?.kind === 'text' &&
        only.text === mark.href &&
        (after === '' || /\s/u.test(after)) &&
        Array.from(mark.href.matchAll(ADDRESS))[0]?.[0] === mark.href;

      return isBare ? mark.href : `[${write(mark.marks, '[', ']', true)}](${mark.href})`;
    }
    case 'italic': {
      const choices = [
        ...(after === '*' ? [] : ['*']),
        ...(WORDISH.test(before) || WORDISH.test(after) ? [] : ['_']),
      ];

      for (const choice of choices) {
        const written = `${choice}${write(mark.marks, choice, choice, isInLink)}${choice}`;
        const [read, ...more] = readMarks(written);

        if (read?.kind === 'italic' && more.length === 0) {
          return written;
        }
      }

      return `*${write(mark.marks, '*', '*', isInLink)}*`;
    }
    case 'bold':
    case 'underline':
    case 'strike':
    case 'spoiler': {
      const pair = PAIRS[mark.kind];

      return `${pair}${write(mark.marks, pair.slice(-1), pair.slice(0, 1), isInLink)}${pair}`;
    }
  }
};

/**
 * Writes runs of formatted text as the marks every Valence app reads, so a reader gives back
 * exactly the runs written: it tries a few ways of nesting the formatting, and last of all wraps
 * each run on its own, keeping the first that reads back the same. Where none does, it lets go of
 * italic and tries again, and then of every style, so the words themselves always come back as
 * they were written even where some formatting cannot.
 *
 * @param runs - The runs, as an editor holds them.
 * @returns Them, written as marks.
 */
const writeMarks = (runs: readonly MarkRun[]): string => {
  const tidied = tidy(runs);
  const natural = ORDERS[0] ?? [];
  const wanted = JSON.stringify(flattenMarks(nest(tidied, natural)));
  const ways = [
    ...ORDERS.map((order) => () => nest(tidied, order)),
    () => tidied.flatMap((run) => nest([run], natural)),
  ];

  for (const way of ways) {
    const written = write(way(), '', '', false);

    if (JSON.stringify(flattenMarks(readMarks(written))) === wanted) {
      return written;
    }
  }

  if (tidied.some((run) => wears(run, 'italic'))) {
    return writeMarks(tidied.map((run) => without(run, 'italic')));
  }

  return tidied.some((run) => run.styles.length > 0)
    ? writeMarks(tidied.map((run) => ({ ...run, styles: [] })))
    : write(nest(tidied, natural), '', '', false);
};

export { writeMarks };
