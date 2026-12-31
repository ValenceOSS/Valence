import { isSameBook } from "@ValenceServer/books/discover/isSameBook";

/**
 * Finds books among a known few the way {@link isSameBook} tells two listings apart, filed by the
 * author's surname so a large library is not walked for every look-up.
 *
 * @param known - The books, each with what to answer when it is found.
 * @returns What finds the answer for a title and author, or undefined where none is the book.
 */
const createBookMatcher = <Value>(
  known: readonly { title: string; author: string | null | undefined; value: Value }[],
): ((title: string, author: string | null | undefined) => Value | undefined) => {
  const surnameOf = (author: string | null | undefined) =>
    (author ?? "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
      .split(" ")
      .at(-1) ?? "";
  const filed = new Map<string, typeof known>();

  for (const book of known) {
    const key = surnameOf(book.author);

    filed.set(key, [...(filed.get(key) ?? []), book]);
  }

  return (title, author) =>
    filed.get(surnameOf(author))?.find((book) => isSameBook(book, { title, author }))?.value;
};

export { createBookMatcher };
