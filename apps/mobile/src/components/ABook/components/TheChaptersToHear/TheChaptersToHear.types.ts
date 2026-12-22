import type { AudiobookTrack } from '@ValenceClient/books/createAudiobookPlayer';
import type { Book, ListeningProgress } from '@ValenceContracts/schemas/Book';

type TheChaptersToHearProps = {
  book: Book;
  tracks: readonly AudiobookTrack[];
  saved: ListeningProgress | null;
  onListen: () => void;
};

export type { TheChaptersToHearProps };
