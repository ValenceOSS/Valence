/**
 * Escapes text to sit inside an XML element.
 *
 * @param text - The text.
 * @returns It escaped.
 */
const xmlTextOf = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export { xmlTextOf };
