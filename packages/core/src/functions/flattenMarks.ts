import type { Mark, MarkRun, MarkStyle } from '@ValenceCore/functions/readMarks.types';

const STYLES: readonly MarkStyle[] = ['bold', 'italic', 'underline', 'strike', 'spoiler', 'code'];

/**
 * Whether two runs carry the same formatting, so they can be told as one.
 *
 * @param one - A run.
 * @param other - Another run.
 * @returns Whether their formatting matches.
 */
const isDressedAlike = (one: MarkRun, other: MarkRun): boolean =>
  one.href === other.href &&
  one.styles.length === other.styles.length &&
  one.styles.every((style, at) => other.styles[at] === style);

/**
 * Lays formatting that nests flat, as runs of text each carrying every style around it and the link
 * it sits in, the way an editor holds it. Styles come in one order whatever order they were nested
 * in, runs with nothing in them are dropped, and neighbours carrying the same formatting are joined.
 *
 * @param marks - The formatting, as read.
 * @returns The runs, in order.
 */
const flattenMarks = (marks: readonly Mark[]): MarkRun[] => {
  const runs: MarkRun[] = [];

  const lay = (inside: readonly Mark[], styles: ReadonlySet<MarkStyle>, href: string | null) => {
    for (const mark of inside) {
      if (mark.kind === 'text' || mark.kind === 'code') {
        const worn = mark.kind === 'code' ? new Set([...styles, 'code' as const]) : styles;
        const run = { text: mark.text, styles: STYLES.filter((style) => worn.has(style)), href };
        const last = runs.at(-1);

        if (run.text === '') {
          continue;
        }

        if (last !== undefined && isDressedAlike(last, run)) {
          runs[runs.length - 1] = { ...last, text: last.text + run.text };
        } else {
          runs.push(run);
        }
      } else if (mark.kind === 'link') {
        lay(mark.marks, styles, mark.href);
      } else {
        lay(mark.marks, new Set([...styles, mark.kind]), href);
      }
    }
  };

  lay(marks, new Set(), null);

  return runs;
};

export { flattenMarks };
