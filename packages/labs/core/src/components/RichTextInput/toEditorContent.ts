import type { JSONContent } from '@tiptap/core';
import { flattenMarks } from '@ValenceCore/functions/flattenMarks';
import { readMessageLines } from '@ValenceCore/functions/readMessageLines';
import type { MessageLine } from '@ValenceCore/functions/readMarks.types';

/**
 * One line of a message as an editor paragraph, its words carrying their formatting as marks.
 *
 * @param line - The line.
 * @returns The paragraph.
 */
const paragraphOf = (line: MessageLine): JSONContent => {
  const content = flattenMarks(line.marks).map((run): JSONContent => ({
    type: 'text',
    text: run.text,
    marks: [
      ...run.styles.map((style) => ({ type: style })),
      ...(run.href === null ? [] : [{ type: 'link', attrs: { href: run.href } }]),
    ],
  }));

  return content.length === 0 ? { type: 'paragraph' } : { type: 'paragraph', content };
};

/**
 * Reads a message written in marks into the document an editor holds: plain lines as paragraphs,
 * a run of quoted lines as one quote, and a run of list items as one bulleted list.
 *
 * @param text - The message, as written.
 * @returns It, as an editor document.
 */
const toEditorContent = (text: string): JSONContent => {
  const blocks: JSONContent[] = [];

  for (const line of readMessageLines(text)) {
    const last = blocks.at(-1);
    const paragraph = paragraphOf(line);

    if (line.kind === 'quote') {
      if (last?.type === 'blockquote') {
        last.content = [...(last.content ?? []), paragraph];
      } else {
        blocks.push({ type: 'blockquote', content: [paragraph] });
      }
    } else if (line.kind === 'item') {
      const item = { type: 'listItem', content: [paragraph] };

      if (last?.type === 'bulletList') {
        last.content = [...(last.content ?? []), item];
      } else {
        blocks.push({ type: 'bulletList', content: [item] });
      }
    } else {
      blocks.push(paragraph);
    }
  }

  return { type: 'doc', content: blocks };
};

export { toEditorContent };
