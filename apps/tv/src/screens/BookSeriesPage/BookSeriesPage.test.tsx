import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, userEvent } from '@testing-library/react-native';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { BookSeriesPage } from '@ValenceTv/screens/BookSeriesPage/BookSeriesPage';
import type { Book } from '@ValenceContracts/schemas/Book';

const { book } = anAudiobook();

const RED_RISING: Book = { ...book, series: { name: 'Red Rising Saga', position: 1 } };

const GOLDEN_SON: Book = {
  ...book,
  id: '6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0b0c',
  title: 'Golden Son',
  series: { name: 'Red Rising Saga', position: 2 },
};

const DUNE: Book = {
  ...book,
  id: '6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0b0d',
  title: 'Dune',
  authors: ['Frank Herbert'],
};

const LIBRARY = 'books';

type Seed = { books?: Book[] | null; name?: string };

const draw = async (seed: Seed = {}) => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  const onOpen = jest.fn();

  if (seed.books !== null) {
    cache.setQueryData(
      bookQueries.inLibrary(LIBRARY).queryKey,
      seed.books ?? [GOLDEN_SON, DUNE, RED_RISING],
    );
  }

  const drawn = await render(
    <QueryClientProvider client={cache}>
      <BookSeriesPage
        libraryIds={[LIBRARY]}
        name={seed.name ?? 'Red Rising Saga'}
        onOpen={onOpen}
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

  return { drawn, onOpen };
};

describe('BookSeriesPage', () => {
  beforeEach(() => {
    global.fetch = jest.fn(() => new Promise<Response>(() => undefined));
  });

  it('waits while the books are read', async () => {
    const { drawn } = await draw({ books: null });

    expect(drawn.container.queryAll((node) => node.type === 'ActivityIndicator')).toHaveLength(1);
  });

  it('says it could not find the series where none of the books are in it any more', async () => {
    const { drawn } = await draw({ books: [DUNE] });

    expect(drawn.getByText('Couldn’t find this series.')).toBeTruthy();
    expect(drawn.container.queryAll((node) => node.type === 'ActivityIndicator')).toHaveLength(0);
  });

  it('names the series, who wrote it and how many books it has, then its books in order', async () => {
    const { drawn } = await draw();

    expect(drawn.getByText('Red Rising Saga')).toBeTruthy();
    expect(drawn.getByText('Pierce Brown   ·   2 books')).toBeTruthy();
    expect(drawn.getAllByText(/^(Red Rising|Golden Son)$/u)).toEqual([
      drawn.getByText('Red Rising'),
      drawn.getByText('Golden Son'),
    ]);
    expect(drawn.queryByText('Dune')).toBeNull();
  });

  it('finds the series however its name is written', async () => {
    const { drawn } = await draw({ name: ' red rising saga' });

    expect(drawn.getByText('Red Rising Saga')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Golden Son, Red Rising Saga, book 2' })).toBeTruthy();
  });

  it('hands back the book chosen', async () => {
    const { drawn, onOpen } = await draw();

    await userEvent.press(
      drawn.getByRole('button', { name: 'Golden Son, Red Rising Saga, book 2' }),
    );

    expect(onOpen).toHaveBeenCalledWith(GOLDEN_SON);
  });
});
