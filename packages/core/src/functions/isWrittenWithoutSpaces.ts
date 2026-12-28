const UNSPACED =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

/**
 * Whether some text is in a script that puts no spaces between its words, such as Japanese or Thai,
 * so that where a word starts and ends cannot be told from it.
 *
 * @param text - The text.
 * @returns Whether it is.
 */
const isWrittenWithoutSpaces = (text: string): boolean => UNSPACED.test(text);

export { isWrittenWithoutSpaces };
