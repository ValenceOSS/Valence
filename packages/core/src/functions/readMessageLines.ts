import { readMarks } from '@ValenceCore/functions/readMarks';
import type { MessageLine } from '@ValenceCore/functions/readMarks.types';

/**
 * Reads a short message a line at a time, the way a chat app such as Discord does: a line opening
 * with `> ` is quoted, one opening with `- ` or `* ` is an item in a list, and any other is a line
 * as it stands, each with its own formatting read.
 *
 * @param text - What was written.
 * @returns Its lines, each saying what kind it is.
 */
const readMessageLines = (text: string): MessageLine[] =>
  text.split('\n').map((line) => {
    const quoted = /^>\s?(.*)$/u.exec(line);
    const listed = /^[-*]\s+(.*)$/u.exec(line);

    return quoted !== null
      ? { kind: 'quote', marks: readMarks(quoted[1] ?? '') }
      : listed !== null
        ? { kind: 'item', marks: readMarks(listed[1] ?? '') }
        : { kind: 'line', marks: readMarks(line) };
  });

export { readMessageLines };
