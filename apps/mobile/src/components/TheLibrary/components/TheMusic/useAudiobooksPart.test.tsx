import { render, userEvent } from '@testing-library/react-native';
import { View } from 'react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';
import { aListening } from '@ValenceClient/testing/aListening';
import { fetchListening } from '@ValenceClient/books/fetchListening';
import { fetchAudiobookDiscovery } from '@ValenceClient/books/fetchAudiobookDiscovery';
import { useEveryBook } from '@ValenceClient/books/useEveryBook';
import { useAudiobooksPart } from '@ValenceMobile/components/TheLibrary/components/TheMusic/useAudiobooksPart';
import type { AudiobookShelf } from '@ValenceContracts/schemas/AudiobookDiscovery';

jest.mock('@ValenceClient/books/fetchListening');
jest.mock('@ValenceClient/books/fetchAudiobookDiscovery');
jest.mock('@ValenceClient/books/useEveryBook', () => ({ useEveryBook: jest.fn() }));

const aShelf = (
  kind: AudiobookShelf['kind'],
  bookId: string | null,
  openLibraryId: number | null,
): AudiobookShelf => ({
  kind,
  about: 'Somebody',
  books: [
    {
      key: kind,
      title: `${kind} book`,
      author: null,
      narrators: [],
      coverUrl: null,
      releaseDate: null,
      runtimeMinutes: null,
      series: null,
      genres: [],
      bookId,
      openLibraryId,
    },
  ],
});

const Probe = ({
  onBook,
  onAsk,
}: {
  onBook: (bookId: string) => void;
  onAsk: (about: 'album' | 'book', id: string) => void;
}) => {
  const part = useAudiobooksPart(onBook, onAsk, true);

  return (
    <>
      {part.above}
      {part.tiles.map((tile) => (
        <View key={tile.key}>{tile.draw(100)}</View>
      ))}
    </>
  );
};

beforeEach(() => {
  installPlatform(aFakePlatform());
});

describe('useAudiobooksPart', () => {
  it('shelves what is being heard and what to discover, and tiles every audiobook', async () => {
    const { book } = anAudiobook();
    const onBook = jest.fn();
    const onAsk = jest.fn();

    jest.mocked(fetchListening).mockResolvedValue([aListening()]);
    jest.mocked(fetchAudiobookDiscovery).mockResolvedValue({
      shelves: [
        aShelf('nextInSeries', 'owned', null),
        aShelf('upcoming', null, 42),
        aShelf('becauseYouFinished', null, null),
        aShelf('narrator', null, null),
        aShelf('author', null, null),
        aShelf('similarSeries', null, null),
        aShelf('trending', null, null),
      ],
    });
    jest
      .mocked(useEveryBook)
      .mockReturnValue({ books: [{ ...book, hasCover: true }], isPending: false });

    const drawn = await render(<Probe onBook={onBook} onAsk={onAsk} />, { wrapper: CacheScope });

    expect(await drawn.findByText('Continue listening')).toBeTruthy();
    expect(await drawn.findByText('Next in your series')).toBeTruthy();
    expect(drawn.getByText('Read by Somebody')).toBeTruthy();
    expect(drawn.getByText('Popular audiobooks')).toBeTruthy();

    await userEvent.press(drawn.getByText('nextInSeries book'));

    expect(onBook).toHaveBeenCalledWith('owned');

    await userEvent.press(drawn.getByText('upcoming book'));

    expect(onAsk).toHaveBeenCalledWith('book', '42');

    await userEvent.press(drawn.getByText('trending book'));

    expect(onAsk).toHaveBeenCalledTimes(1);
  });

  it('wears an audiobook’s place in its series on its tile', async () => {
    const { book } = anAudiobook({ series: { name: 'Red Rising Saga', position: 1 } });

    jest.mocked(fetchListening).mockResolvedValue([]);
    jest.mocked(fetchAudiobookDiscovery).mockResolvedValue({ shelves: [] });
    jest.mocked(useEveryBook).mockReturnValue({ books: [book], isPending: false });

    const drawn = await render(<Probe onBook={jest.fn()} onAsk={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(await drawn.findByLabelText('Red Rising Saga, book 1')).toBeTruthy();
    expect(drawn.getByText('#1')).toBeTruthy();
  });
});
