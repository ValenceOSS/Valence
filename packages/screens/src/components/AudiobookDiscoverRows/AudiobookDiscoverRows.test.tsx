import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { fetchAudiobookDiscovery } from '@ValenceClient/books/fetchAudiobookDiscovery';
import { AudiobookDiscoverRows } from './AudiobookDiscoverRows';
import type { AudiobookShelf } from '@ValenceContracts/schemas/AudiobookDiscovery';

vi.mock('@ValenceClient/books/fetchAudiobookDiscovery', () => ({
  fetchAudiobookDiscovery: vi.fn(),
  fetchAudiobookRequestKey: vi.fn(),
}));
vi.mock('@ValenceScreens/books/useAudiobookWishes', () => ({
  useAudiobookWishes: () => ({ isFollowing: () => false, follow: vi.fn(), hide: vi.fn() }),
}));

const BOOK = {
  key: 'B1',
  title: 'A Book',
  author: null,
  narrators: [],
  coverUrl: null,
  releaseDate: null,
  runtimeMinutes: null,
  series: null,
  genres: [],
  bookId: null,
  openLibraryId: null,
};

const aShelf = (kind: AudiobookShelf['kind'], about: string | null = null): AudiobookShelf => ({
  kind,
  about,
  books: [{ ...BOOK, key: kind }],
});

afterEach(() => {
  vi.mocked(fetchAudiobookDiscovery).mockReset();
});

describe('AudiobookDiscoverRows', () => {
  it('heads each shelf by why its books were chosen', async () => {
    vi.mocked(fetchAudiobookDiscovery).mockResolvedValue({
      shelves: [
        aShelf('nextInSeries'),
        aShelf('upcoming'),
        aShelf('becauseYouFinished', 'Dune'),
        aShelf('narrator', 'Ray Porter'),
        aShelf('author', 'Ursula Le Guin'),
        aShelf('similarSeries'),
        aShelf('trending'),
      ],
    });

    renderInAnAddress(<AudiobookDiscoverRows onOpen={vi.fn()} />);

    for (const name of [
      'Next in your series',
      'Coming soon in your series',
      'Because you finished Dune',
      'More read by Ray Porter',
      'More from Ursula Le Guin',
      'Series like yours',
      'Popular audiobooks',
    ]) {
      expect(await screen.findByRole('region', { name })).toBeInTheDocument();
    }
  });

  it('keeps to the shelves asked for, waiting quietly while they are found', async () => {
    vi.mocked(fetchAudiobookDiscovery).mockResolvedValue({
      shelves: [aShelf('nextInSeries'), aShelf('trending')],
    });

    renderInAnAddress(<AudiobookDiscoverRows kinds={['trending']} onOpen={vi.fn()} />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(await screen.findByRole('region', { name: 'Popular audiobooks' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Next in your series' })).not.toBeInTheDocument();
  });

  it('says it is finding audiobooks while it looks', () => {
    vi.mocked(fetchAudiobookDiscovery).mockReturnValue(new Promise(() => undefined));

    renderInAnAddress(<AudiobookDiscoverRows onOpen={vi.fn()} />);

    expect(screen.getByRole('status', { name: 'Finding audiobooks for you' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AudiobookDiscoverRows.displayName).toBe('AudiobookDiscoverRows');
  });
});
