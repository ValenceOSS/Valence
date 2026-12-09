import type { BookStanding, SaveBookStanding } from '@ValenceContracts/schemas/BookStanding';

type BookStandingStore = {
  list: (profileId: string) => Promise<BookStanding[]>;
  save: (profileId: string, bookId: string, standing: SaveBookStanding) => Promise<BookStanding>;
  forget: (profileId: string, bookId: string) => Promise<void>;
};

export type { BookStandingStore };
