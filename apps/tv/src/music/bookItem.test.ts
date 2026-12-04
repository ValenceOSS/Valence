import { bookCoverUrl } from '@ValenceClient/books/fetchBooks';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { bookItem } from '@ValenceTv/music/bookItem';

describe('bookItem', () => {
  it('names an audiobook with its cover, and opens it when chosen', () => {
    const { book } = anAudiobook();
    const onOpen = jest.fn();
    const item = bookItem({ ...book, hasCover: true }, 'Pierce Brown', onOpen);

    expect(item).toMatchObject({
      kind: 'book',
      id: book.id,
      title: book.title,
      detail: 'Pierce Brown',
      art: bookCoverUrl(book.id),
      view: null,
    });

    item.act?.();

    expect(onOpen).toHaveBeenCalledWith(book.id);
  });

  it('has no picture where the book has no cover', () => {
    const { book } = anAudiobook();

    expect(bookItem({ ...book, hasCover: false }, '', jest.fn()).art).toBeNull();
  });
});
