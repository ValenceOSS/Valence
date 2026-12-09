import { flattenMarks } from '@ValenceCore/functions/flattenMarks';
import { readMessageLines } from '@ValenceCore/functions/readMessageLines';

/**
 * A message without the blank lines at its start and end, such as an empty list item or quote left
 * open after the last words, which hold nothing to show. Lines with words keep every character,
 * since a space taken from the start of one could make it read as a quote or a list.
 *
 * @param text - The message, written in marks.
 * @returns It without blank lines at either end, or nothing where every line is blank.
 */
const trimMessage = (text: string): string => {
  const lines = text.split('\n');
  const isBlank = (line: string) =>
    readMessageLines(line).every((read) =>
      flattenMarks(read.marks).every((run) => run.text.trim() === ''),
    );
  const first = lines.findIndex((line) => !isBlank(line));
  const last = lines.findLastIndex((line) => !isBlank(line));

  return first === -1 ? '' : lines.slice(first, last + 1).join('\n');
};

export { trimMessage };
