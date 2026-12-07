import type { BookAbout } from '@ValenceContracts/schemas/BookAbout';

type BookAboutSectionsProps = {
  known: BookAbout;
  author: string | null;
  onOpenBook: (bookId: string) => void;
  onAsk?: (asking: string) => void;
};

export type { BookAboutSectionsProps };
