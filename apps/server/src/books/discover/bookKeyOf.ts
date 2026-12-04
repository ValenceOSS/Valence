/**
 * What tells one book from another whatever a shop or a file calls it: the words of its title before
 * any subtitle, lower case and without punctuation, and its author's surname.
 *
 * @param title - The title.
 * @param author - Who wrote it, where known.
 * @returns The key.
 */
const bookKeyOf = (title: string, author: string | null | undefined): string => {
  const words = (text: string) =>
    text
      .toLowerCase()
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  const titled = words(title.split(/[:(]/u)[0] ?? title);
  const surname =
    author === null || author === undefined ? '' : (words(author).split(' ').at(-1) ?? '');

  return `${titled}|${surname}`;
};

export { bookKeyOf };
