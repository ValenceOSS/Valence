import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { ListeningRow } from './ListeningRow';
import type { RecentlyPlayedShelfProps } from '@ValenceScreens/components/RecentlyPlayedShelf/RecentlyPlayedShelf.types';
import type { AudiobookDiscoverRowsProps } from '@ValenceScreens/components/AudiobookDiscoverRows/AudiobookDiscoverRows.types';
import type { ContinueListeningProps } from '@ValenceScreens/components/ContinueListening/ContinueListening.types';
import type { AlbumShelfProps } from '@ValenceScreens/components/AlbumShelf/AlbumShelf.types';
import type { MixShelfProps } from '@ValenceScreens/components/MixShelf/MixShelf.types';
import { anAudiobook } from '@ValenceClient/testing/anAudiobook';

vi.mock('@ValenceScreens/components/ContinueListening/ContinueListening', () => ({
  ContinueListening: ({ onOpen }: ContinueListeningProps) => (
    <button
      type="button"
      onClick={() => {
        onOpen(anAudiobook().book);
      }}
    >
      Continue listening
    </button>
  ),
}));

vi.mock('@ValenceScreens/components/AudiobookDiscoverRows/AudiobookDiscoverRows', () => ({
  AudiobookDiscoverRows: ({ kinds, onOpen }: AudiobookDiscoverRowsProps) => (
    <button
      type="button"
      onClick={() => {
        onOpen('next-book');
      }}
    >
      {(kinds ?? []).join(',')}
    </button>
  ),
}));

vi.mock('@ValenceScreens/components/AlbumShelf/AlbumShelf', () => ({
  AlbumShelf: ({ heading, albums }: AlbumShelfProps) => (
    <p>{`${heading}: ${albums.length.toString()}`}</p>
  ),
}));

vi.mock('@ValenceScreens/components/RecentlyPlayedShelf/RecentlyPlayedShelf', () => ({
  RecentlyPlayedShelf: ({ heading, items }: RecentlyPlayedShelfProps) => (
    <p>{`${heading}: ${items.map((item) => item.kind).join(',')}`}</p>
  ),
}));

vi.mock('@ValenceScreens/components/MixShelf/MixShelf', () => ({
  MixShelf: ({ heading, mixes }: MixShelfProps) => (
    <p>{`${heading}: ${mixes.map((mix) => mix.id).join(',')}`}</p>
  ),
}));

vi.mock('@ValenceScreens/components/RadioRow/RadioRow', () => ({ RadioRow: () => <p>radio</p> }));

const ALBUM = {
  id: '00000000-0000-4000-8000-000000000001',
  libraryId: '00000000-0000-4000-8000-000000000002',
  title: 'Album',
  artist: { id: '00000000-0000-4000-8000-000000000003', name: 'Artist' },
  year: 2023,
  genres: [],
  hasArtwork: true,
  isCompilation: false,
  trackCount: 1,
  durationSeconds: 60,
  sizeBytes: 1,
  isExplicit: false,
  addedAt: '2026-09-23T00:00:00.000Z',
};

const aMix = (id: string, kind: string) => ({
  id,
  kind,
  title: id,
  detail: 'x',
  trackCount: 1,
  coverAlbumIds: [],
  faces: [],
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ListeningRow', () => {
  it('opens a book being listened to, and the next one in a series', async () => {
    vi.stubGlobal('fetch', answerMusicRequests());

    const view = renderInAnAddress(<ListeningRow row="audiobooks" />);

    await userEvent.click(screen.getByRole('button', { name: 'Continue listening' }));

    expect(window.location.search).toContain(anAudiobook().book.id);

    view.rerender(<ListeningRow row="nextInSeries" />);

    await userEvent.click(screen.getByRole('button', { name: 'nextInSeries' }));

    expect(window.location.search).toContain('next-book');
  });

  it('shelves only the mixes made for the profile', async () => {
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/music/mixes': { mixes: [aMix('daily-1', 'daily'), aMix('genre-rock', 'genre')] },
      }),
    );

    renderInAnAddress(<ListeningRow row="madeForYou" />);

    expect(await screen.findByText(/^Made for .+: daily-1$/u)).toBeInTheDocument();
  });

  it('shelves what was played lately, what is new, and the radio', async () => {
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/music/albums': { albums: [ALBUM] },
        '/api/music/recently-played': {
          items: [{ kind: 'liked' }, { kind: 'album', album: ALBUM }],
        },
      }),
    );

    const view = renderInAnAddress(<ListeningRow row="played" />);

    expect(await screen.findByText('Recently played: liked,album')).toBeInTheDocument();

    view.rerender(<ListeningRow row="newMusic" />);

    expect(await screen.findByText('New music: 1')).toBeInTheDocument();

    view.rerender(<ListeningRow row="radio" />);

    expect(screen.getByText('radio')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ListeningRow.displayName).toBe('ListeningRow');
  });
});
