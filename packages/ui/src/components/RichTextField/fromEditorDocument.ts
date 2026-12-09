import type { Node } from '@tiptap/pm/model';
import { writeMessageLines } from '@ValenceCore/functions/writeMessageLines';
import type { MarkRun, MarkStyle, RunLine } from '@ValenceCore/functions/readMarks.types';

const STYLES: readonly MarkStyle[] = ['bold', 'italic', 'underline', 'strike', 'spoiler', 'code'];

/**
 * The words of one editor paragraph as runs, each carrying its styles and the link it sits in.
 *
 * @param paragraph - The paragraph.
 * @returns Its runs.
 */
const runsOf = (paragraph: Node): MarkRun[] => {
  const runs: MarkRun[] = [];

  paragraph.forEach((child) => {
    const names = child.marks.map((mark) => mark.type.name);
    const link = child.marks.find((mark) => mark.type.name === 'link');

    runs.push({
      text: child.text ?? '',
      styles: STYLES.filter((style) => names.includes(style)),
      href: typeof link?.attrs['href'] === 'string' ? link.attrs['href'] : null,
    });
  });

  return runs;
};

/**
 * Writes what an editor holds as a message in marks, one line for each paragraph: a paragraph in a
 * quote as a quoted line and one in a list as a list item, the innermost winning where they nest.
 * Empty lines at the end are left off, so a list or quote left open writes nothing extra.
 *
 * @param doc - The editor's document.
 * @returns The message, written.
 */
const fromEditorDocument = (doc: Node): string => {
  const lines: RunLine[] = [];

  const walk = (node: Node, kind: RunLine['kind']) => {
    if (node.type.name === 'paragraph') {
      lines.push({ kind, runs: runsOf(node) });

      return;
    }

    node.forEach((child) => {
      walk(
        child,
        node.type.name === 'listItem' ? 'item' : node.type.name === 'blockquote' ? 'quote' : kind,
      );
    });
  };

  walk(doc, 'line');

  while (lines.length > 0 && lines.at(-1)?.runs.every((run) => run.text.trim() === '') === true) {
    lines.pop();
  }

  return writeMessageLines(lines);
};

export { fromEditorDocument };
