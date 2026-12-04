import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { fetchAudiobookRequestKey } from '@ValenceClient/books/fetchAudiobookDiscovery';
import { DiscoveredAudiobookTile } from './DiscoveredAudiobookTile';
import type { DiscoveredAudiobook } from '@ValenceContracts/schemas/AudiobookDiscovery';

const notify = vi.hoisted(() => ({ say: vi.fn() }));
const wishes = vi.hoisted(() => ({
  isFollowing: vi.fn((kind: string) => kind === 'author'),
  follow: vi.fn<(wanted: { kind: string }, isFollowed: boolean) => void>(),
  hide: vi.fn<(unwanted: { kind: string }, isHidden: boolean) => void>(),
}));

vi.mock('@ValenceUI/notify', () => ({ notify }));
vi.mock('@ValenceScreens/books/useAudiobookWishes', () => ({ useAudiobookWishes: () => wishes }));
vi.mock('@ValenceClient/books/fetchAudiobookDiscovery', () => ({
  fetchAudiobookDiscovery: vi.fn(),
  fetchAudiobookRequestKey: vi.fn(),
}));

const BOOK: DiscoveredAudiobook = {
  key: 'B1',
  title: 'Mistborn',
  author: 'Brandon Sanderson',
  narrators: ['Michael Kramer'],
  coverUrl: null,
  releaseDate: '2006-07-17',
  runtimeMinutes: 1500,
  series: { key: 'S1', name: 'Mistborn', position: '1' },
  genres: ['Fantasy'],
  bookId: null,
  openLibraryId: 42,
};

const TODAY = '2026-12-04';

beforeEach(() => {
  notify.say.mockReset();
  wishes.follow.mockReset();
  wishes.hide.mockReset();
});

const openMenu = async () => {
  await userEvent.pointer({
    keys: '[MouseRight]',
    target: screen.getByRole('button', { name: /^Mistborn/ }),
  });
};

describe('DiscoveredAudiobookTile', () => {
  it('names the book, who wrote it and where it falls in its series, and asks for it', async () => {
    renderInAnAddress(<DiscoveredAudiobookTile book={BOOK} today={TODAY} onOpen={vi.fn()} />);

    expect(screen.getByText('Brandon Sanderson · Book 1')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^Mistborn/ }));

    expect(window.location.search).toContain('book%3A42');
  });

  it('opens a book already in the library', async () => {
    const onOpen = vi.fn();

    renderInAnAddress(
      <DiscoveredAudiobookTile book={{ ...BOOK, bookId: 'mine' }} today={TODAY} onOpen={onOpen} />,
    );

    expect(screen.getByText('In your library')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^Mistborn/ }));

    expect(onOpen).toHaveBeenCalledWith('mine');
  });

  it('finds the key to ask by where it is not known, and says so where there is none', async () => {
    vi.mocked(fetchAudiobookRequestKey).mockResolvedValue(null);

    renderInAnAddress(
      <DiscoveredAudiobookTile
        book={{
          ...BOOK,
          openLibraryId: null,
          releaseDate: '2099-01-01',
          series: null,
          author: null,
        }}
        today={TODAY}
        onOpen={vi.fn()}
      />,
    );

    expect(screen.getByText(/^Out /)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^Mistborn/ }));

    await vi.waitFor(() => {
      expect(notify.say).toHaveBeenCalledWith('That audiobook can’t be requested yet.');
    });
    expect(fetchAudiobookRequestKey).toHaveBeenCalledWith('Mistborn', null);
  });

  it('follows the series and stops following the author from its menu', async () => {
    renderInAnAddress(<DiscoveredAudiobookTile book={BOOK} today={TODAY} onOpen={vi.fn()} />);

    await openMenu();
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Follow Mistborn' }));

    expect(wishes.follow).toHaveBeenCalledWith(
      { kind: 'series', key: 'S1', name: 'Mistborn' },
      true,
    );

    await openMenu();
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Stop following Brandon Sanderson' }),
    );

    expect(wishes.follow).toHaveBeenLastCalledWith(
      { kind: 'author', key: 'Brandon Sanderson', name: 'Brandon Sanderson' },
      false,
    );
  });

  it('hides the book, its author, its narrator or its genre from its menu', async () => {
    renderInAnAddress(<DiscoveredAudiobookTile book={BOOK} today={TODAY} onOpen={vi.fn()} />);

    for (const name of [
      'Not interested',
      'Don’t suggest books by Brandon Sanderson',
      'Don’t suggest books read by Michael Kramer',
      'Don’t suggest Fantasy',
    ]) {
      await openMenu();
      await userEvent.click(await screen.findByRole('menuitem', { name }));
    }

    expect(wishes.hide.mock.calls.map(([hidden]) => hidden.kind)).toEqual([
      'book',
      'author',
      'narrator',
      'genre',
    ]);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DiscoveredAudiobookTile.displayName).toBe('DiscoveredAudiobookTile');
  });
});
