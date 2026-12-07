/**
 * Writes a piece of text as a quoted string in a gettext file.
 *
 * @param text - The text.
 * @returns It quoted, with what gettext escapes escaped.
 */
const poTextOf = (text: string): string =>
  `"${text.replaceAll('\\', '\\\\').replaceAll('"', '\\"').replaceAll('\n', '\\n')}"`;

export { poTextOf };
