import type { BookAbout } from '@ValenceContracts/schemas/BookAbout';
import type { UnstoodTitle } from '@ValenceServer/requests/catalogue/UnstoodTitle';

type BookAboutFound = Omit<BookAbout, 'byAuthor' | 'alike'> & {
  byAuthor: UnstoodTitle[];
  alike: UnstoodTitle[];
};

export type { BookAboutFound };
