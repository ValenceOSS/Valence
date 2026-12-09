import { writeMarks } from '@ValenceCore/functions/writeMarks';
import type { RunLine } from '@ValenceCore/functions/readMarks.types';

/**
 * Writes a message's lines as the marks every Valence app reads: a quote after `> `, a list item
 * after `- `, and a plain line that would otherwise be read as either with its first mark escaped.
 *
 * @param lines - The lines, as an editor holds them.
 * @returns The message, written.
 */
const writeMessageLines = (lines: readonly RunLine[]): string =>
  lines
    .map(({ kind, runs }) => {
      const written = writeMarks(runs);

      return kind === 'quote'
        ? `> ${written}`
        : kind === 'item'
          ? `- ${written}`
          : /^(?:>|-\s)/u.test(written)
            ? `\\${written}`
            : written;
    })
    .join('\n');

export { writeMessageLines };
