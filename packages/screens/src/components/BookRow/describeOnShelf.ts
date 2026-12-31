import type { Book } from "@ValenceContracts/schemas/Book";
import { t } from "@ValenceI18n/t";

/**
 * What goes under a book on a shelf: who wrote an ebook or an audiobook, or how many chapters a
 * comic has.
 *
 * @param book - The book.
 * @returns The line under its cover.
 */
const describeOnShelf = (book: Book): string =>
  book.layout === "reflow" || book.layout === "audio"
    ? book.authors === null || book.authors.length === 0
      ? book.layout === "audio"
        ? t("common.audiobook")
        : t("common.ebook")
      : book.authors.join(", ")
    : t("common.count.chapters", { count: book.chapterCount });

export { describeOnShelf };
