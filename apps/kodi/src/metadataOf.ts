import { xmlTextOf } from '@ValenceKodi/xmlTextOf';

/**
 * Writes one of the add-on's descriptions for Kodi's add-on browser, once for each language that has
 * it in its own words, and in English for the rest.
 *
 * @param element - The element, `summary` or `description`.
 * @param said - What it says in each of Kodi's languages.
 * @returns The elements, one to a line.
 */
const metadataOf = (element: string, said: ReadonlyMap<string, string>): string =>
  [...said]
    .map(
      ([language, text]) =>
        `        <${element} lang="${language}">${xmlTextOf(text)}</${element}>`,
    )
    .join('\n');

export { metadataOf };
