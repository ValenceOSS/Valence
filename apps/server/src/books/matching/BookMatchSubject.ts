import type { Book } from "@ValenceContracts/schemas/Book";
import type { MatchedChapter } from "@ValenceServer/books/matching/MatchedChapter";

type BookMatchSubject = {
  book: Book;
  seconds: number | null;
  files: string[];
  asin: string | null;
  chapters: MatchedChapter[];
};

export type { BookMatchSubject };
