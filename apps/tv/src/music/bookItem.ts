import { bookCoverUrl } from '@ValenceClient/books/fetchBooks';
import type { Book } from '@ValenceContracts/schemas/Book';
import type { MusicItem } from '@ValenceTv/music/MusicItem';

/**
 * An audiobook in the library as a tile on a shelf of what somebody listens to: its cover and a line
 * about it, opening its page when chosen.
 *
 * @param book - The book.
 * @param detail - The line beneath, such as how much is left.
 * @param onOpen - Told to open it.
 * @returns The tile's item.
 */
const bookItem = (book: Book, detail: string, onOpen: (bookId: string) => void): MusicItem => ({
  kind: 'book',
  id: book.id,
  title: book.title,
  detail,
  art: book.hasCover ? bookCoverUrl(book.id) : null,
  view: null,
  act: () => {
    onOpen(book.id);
  },
});

export { bookItem };
