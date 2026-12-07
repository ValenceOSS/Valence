import type { Formatting, Selected } from './formatSelection.types';

const WRAPS: Partial<Record<Formatting, string>> = {
  bold: '**',
  italic: '*',
  underline: '__',
  strike: '~~',
  code: '`',
  spoiler: '||',
};

const LEADS: Partial<Record<Formatting, string>> = {
  quote: '> ',
  list: '- ',
};

const WEB = 'https://';

/**
 * Formats what is chosen in a message the way a word processor's toolbar does, by writing the marks
 * the formatting is read from: around the chosen words, or where the caret is so they can be typed
 * into; at the start of every line chosen for a quote or a list; and as a link around the chosen
 * words with the address left chosen to be typed. Formatting already there is taken off instead, so
 * a second press undoes the first. Nothing changes where the result would run past the limit.
 *
 * @param selected - The message and what is chosen in it.
 * @param formatting - The formatting to put on, or take off.
 * @param limit - How long a message may be.
 * @returns The message and what to leave chosen.
 */
const formatSelection = (
  { text, start, end }: Selected,
  formatting: Formatting,
  limit: number,
): Selected => {
  const before = text.slice(0, start);
  const chosen = text.slice(start, end);
  const after = text.slice(end);
  const wrap = WRAPS[formatting];
  const lead = LEADS[formatting];
  const fits = (next: Selected) => (next.text.length > limit ? { text, start, end } : next);

  if (wrap !== undefined) {
    if (before.endsWith(wrap) && after.startsWith(wrap)) {
      return {
        text: before.slice(0, -wrap.length) + chosen + after.slice(wrap.length),
        start: start - wrap.length,
        end: end - wrap.length,
      };
    }

    return fits({
      text: before + wrap + chosen + wrap + after,
      start: start + wrap.length,
      end: end + wrap.length,
    });
  }

  if (lead !== undefined) {
    const from = before.lastIndexOf('\n') + 1;
    const lines = text.slice(from, end).split('\n');
    const isAll = lines.every((line) => line.startsWith(lead));
    const changed = lines.map((line) =>
      isAll ? line.slice(lead.length) : line.startsWith(lead) ? line : lead + line,
    );
    const shift = isAll ? -lead.length : lead.length;
    const grown = changed.join('\n').length - lines.join('\n').length;

    return fits({
      text: text.slice(0, from) + changed.join('\n') + after,
      start: Math.max(from, start + shift),
      end: end + grown,
    });
  }

  const opened = `${before}[${chosen}](`;

  return fits({
    text: `${opened}${WEB})${after}`,
    start: opened.length,
    end: opened.length + WEB.length,
  });
};

export { formatSelection };
