import { includesTitle } from "@ValenceServer/books/about/includesTitle";
import type { BookAboutFound } from "@ValenceServer/books/about/BookAboutFound";
import type { BookDetailsAsk } from "@ValenceServer/books/about/BookDetailsAsk";

type BookDetailsSources = {
  audible: (ask: BookDetailsAsk) => Promise<BookAboutFound | null>;
  hardcover: (ask: BookDetailsAsk) => Promise<BookAboutFound | null>;
  openLibrary: (ask: BookDetailsAsk) => Promise<BookAboutFound | null>;
};

/**
 * What is known of a book, from the sources that know books best for it, and Open Library only
 * where neither of those has it: Audible first for an audiobook, or anything named by an ASIN, then
 * Hardcover; Hardcover first for anything else, then Audible. The first that has the book answers
 * for all of it, so a page never mixes one source's author with another's rating — but for the
 * books like it, which Hardcover does not keep, so those come from Audible for a book Hardcover
 * describes. A book already among the author's others is not offered again as one like it.
 *
 * @param sources - Where to look; Hardcover answering nothing where the household has no key.
 * @returns A way to read what is known of a book.
 */
const createBookDetails =
  (sources: BookDetailsSources) =>
  async (ask: BookDetailsAsk): Promise<BookAboutFound | null> => {
    let fromAudible: Promise<BookAboutFound | null> | null = null;
    const audible = (asked: BookDetailsAsk) => {
      fromAudible ??= sources.audible(asked);

      return fromAudible;
    };
    const first = ask.isHeard || ask.asin !== null ? audible : sources.hardcover;
    const second = first === audible ? sources.hardcover : audible;
    const found = (await first(ask)) ?? (await second(ask)) ?? (await sources.openLibrary(ask));

    if (found === null) {
      return null;
    }

    const alike =
      found.source === "hardcover" && found.alike.length === 0
        ? ((await audible(ask))?.alike ?? [])
        : found.alike;

    return {
      ...found,
      alike: alike.filter(
        (one) => !found.byAuthor.some((by) => includesTitle(by.title, one.title)),
      ),
    };
  };

export type { BookDetailsSources };

export { createBookDetails };
