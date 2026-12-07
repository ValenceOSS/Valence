import { poTextOf } from '@ValenceKodi/poTextOf';

type PoFile = {
  language: string;
  numbered: ReadonlyMap<string, number>;
  english: ReadonlyMap<string, string>;
  translated: ReadonlyMap<string, string>;
};

/**
 * Writes the add-on's strings in one language as the gettext file Kodi reads, each under the number
 * Kodi looks it up by. A string still in English is left untranslated, so Kodi says the English.
 *
 * @param file - The language, each string's number, its English, and its translation.
 * @returns The file's text.
 */
const poFileOf = ({ language, numbered, english, translated }: PoFile): string => {
  const head = [
    '# Written by the Kodi add-on build from packages/i18n. Change the strings there.',
    'msgid ""',
    'msgstr ""',
    poTextOf('Content-Type: text/plain; charset=UTF-8\n'),
    poTextOf(`Language: ${language}\n`),
    '',
  ];
  const entries = [...numbered].flatMap(([handler, number]) => {
    const said = english.get(handler) ?? handler;
    const theirs = translated.get(handler);

    return [
      `msgctxt ${poTextOf(`#${number.toString()}`)}`,
      `msgid ${poTextOf(said)}`,
      `msgstr ${poTextOf(theirs === undefined || theirs === said ? '' : theirs)}`,
      '',
    ];
  });

  return [...head, ...entries].join('\n');
};

export type { PoFile };

export { poFileOf };
