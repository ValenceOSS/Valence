import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, userEvent } from '@testing-library/react-native';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { aListening } from '@ValenceClient/testing/aListening';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { Books } from '@ValenceTv/screens/Books/Books';
import type { Book, BookListening } from '@ValenceContracts/schemas/Book';

const { book } = anAudiobook();

const GOLDEN_SON: Book = {
  ...book,
  id: '6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0b0c',
  title: 'Golden Son',
};

const LIBRARY = 'books';

const SAGA_FIRST: Book = { ...book, series: { name: 'Red Rising Saga', position: 1 } };

const SAGA_SECOND: Book = { ...GOLDEN_SON, series: { name: 'Red Rising Saga', position: 2 } };

type Seed = { books?: Book[] | null; listening?: BookListening[] };

const draw = async (seed: Seed = {}) => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  const onOpen = jest.fn();
  const onOpenSeries = jest.fn();
  const onFeature = jest.fn();

  if (seed.books !== null) {
    cache.setQueryData(bookQueries.inLibrary(LIBRARY).queryKey, seed.books ?? [book, GOLDEN_SON]);
  }

  cache.setQueryData(bookQueries.listening().queryKey, seed.listening ?? []);

  const drawn = await render(
    <QueryClientProvider client={cache}>
      <Books
        libraryIds={[LIBRARY]}
        onOpen={onOpen}
        onOpenSeries={onOpenSeries}
        onFeature={onFeature}
        upTo={null}
      />
    </QueryClientProvider>,
  );

  const [page] = drawn.container.queryAll(
    (node) => node.type === 'View' && typeof node.props.onLayout === 'function',
  );

  if (page !== undefined) {
    await fireEvent(page, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 1920, height: 1080 } },
    });
  }

  return { drawn, onOpen, onOpenSeries, onFeature };
};

describe('Books', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    global.fetch = jest.fn(() => new Promise<Response>(() => undefined));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('waits while the books are read', async () => {
    const { drawn } = await draw({ books: null });

    expect(drawn.container.queryAll((node) => node.type === 'ActivityIndicator')).toHaveLength(1);
  });

  it('says so when there is nothing to listen to', async () => {
    const { drawn } = await draw({ books: [{ ...book, hasAudio: false }] });

    expect(drawn.getByText('No audiobooks yet.')).toBeTruthy();
  });

  it('lists every audiobook by title, naming the first large, lit by its cover', async () => {
    const { drawn, onFeature } = await draw();

    expect(drawn.getByText('All audiobooks')).toBeTruthy();
    expect(drawn.getAllByText('Golden Son')).toHaveLength(2);
    expect(onFeature).toHaveBeenLastCalledWith(`/api/books/${GOLDEN_SON.id}/cover`);
    expect(drawn.queryByText('Continue listening')).toBeNull();
    expect(drawn.queryByText('Book series')).toBeNull();
  });

  it('puts the books somebody is partway through first, saying where they are', async () => {
    const { drawn } = await draw({ listening: [aListening()] });

    expect(drawn.getByText('Continue listening')).toBeTruthy();
    expect(drawn.getByText('Part 2 · 9 min left')).toBeTruthy();
    expect(drawn.getAllByText('Red Rising')).toHaveLength(3);
  });

  it('shelves every series after what is partway through, and opens the one chosen', async () => {
    jest.useRealTimers();

    const { drawn, onOpenSeries } = await draw({
      books: [SAGA_FIRST, SAGA_SECOND],
      listening: [aListening()],
    });

    expect(drawn.getAllByText(/^(Continue listening|Book series|All audiobooks)$/u)).toEqual([
      drawn.getByText('Continue listening'),
      drawn.getByText('Book series'),
      drawn.getByText('All audiobooks'),
    ]);

    await userEvent.press(drawn.getByRole('button', { name: 'Red Rising Saga, 2 books' }));

    expect(onOpenSeries).toHaveBeenCalledWith({
      name: 'Red Rising Saga',
      books: [SAGA_FIRST, SAGA_SECOND],
    });
  });

  it('lights the page with the book the remote rests on', async () => {
    const { drawn, onFeature } = await draw();

    const [first] = drawn.getAllByRole('button', { name: 'Red Rising' });

    if (first === undefined) {
      throw new Error('Red Rising is not on the page');
    }

    await fireEvent(first, 'focus');
    await act(() => {
      jest.advanceTimersByTime(500);
    });

    expect(onFeature).toHaveBeenLastCalledWith(`/api/books/${book.id}/cover`);
  });

  it('hands back the book chosen', async () => {
    jest.useRealTimers();

    const { drawn, onOpen } = await draw();

    await userEvent.press(drawn.getByRole('button', { name: 'Golden Son' }));

    expect(onOpen).toHaveBeenCalledWith(GOLDEN_SON);
  });

  it('draws a big library a few rows at a time, more as the page nears its end', async () => {
    const many = Array.from({ length: 60 }, (_, at) => ({
      ...book,
      id: `00000000-0000-4000-8000-${at.toString().padStart(12, '0')}`,
      title: `Book ${at.toString().padStart(2, '0')}`,
    }));
    const { drawn } = await draw({ books: many });

    expect(drawn.queryByText('Book 23')).toBeTruthy();
    expect(drawn.queryByText('Book 24')).toBeNull();

    const [list] = drawn.container.queryAll(
      (node) => node.type === 'RCTScrollView' || typeof node.props.onScroll === 'function',
    );

    if (list !== undefined) {
      await fireEvent.scroll(list, {
        nativeEvent: {
          contentOffset: { x: 0, y: 900 },
          contentSize: { width: 1920, height: 1600 },
          layoutMeasurement: { width: 1920, height: 830 },
        },
      });
    }

    expect(drawn.queryByText('Book 24')).toBeTruthy();
  });
});
