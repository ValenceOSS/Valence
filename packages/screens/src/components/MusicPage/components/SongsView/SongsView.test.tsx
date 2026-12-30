import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { aFakeMusicPlayer } from '@ValenceClient/testing/aFakeMusicPlayer';
import { aTrack } from '@ValenceClient/testing/aTrack';
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import { SongsView } from './SongsView';

vi.mock('@ValenceClient/music/theMusicPlayer', () => ({ theMusicPlayer: () => fake.player }));

let fake = aFakeMusicPlayer();

const SONGS = [aTrack(1), aTrack(2)];

const answers = (body: object) =>
  answerMusicRequests({
    '/api/music/genres': { genres: ['Rock'] },
    '/api/music/songs': JsonValueSchema.parse(body),
  });

/**
 * Every address the stand-in server was asked for.
 *
 * @param fetchMock - The stand-in.
 * @returns The addresses.
 */
const asked = (fetchMock: ReturnType<typeof answers>): string[] =>
  fetchMock.mock.calls.map(([input]) =>
    typeof input === 'string' ? input : input instanceof URL ? input.href : input.url,
  );

beforeEach(() => {
  fake = aFakeMusicPlayer();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('SongsView', () => {
  it('says how many songs there are and how long they last, and plays them all', async () => {
    vi.stubGlobal('fetch', answers({ tracks: SONGS, total: 2, totalSeconds: 3600 }));

    renderInAnAddress(<SongsView />);

    expect(await screen.findByText(/^2 songs ·/)).toHaveTextContent('2 songs · 1:00:00');

    await userEvent.click(screen.getByRole('button', { name: 'Play' }));

    expect(fake.player.play).toHaveBeenCalledWith(SONGS, 0, {
      source: { kind: 'tracks', id: null, name: 'Songs' },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Shuffle the songs' }));

    expect(fake.player.play).toHaveBeenLastCalledWith(SONGS, expect.any(Number), {
      source: { kind: 'tracks', id: null, name: 'Songs' },
      isShuffled: true,
    });
  });

  it('searches and sorts the songs', async () => {
    const fetchMock = answers({ tracks: SONGS, total: 2, totalSeconds: 60 });

    vi.stubGlobal('fetch', fetchMock);

    renderInAnAddress(<SongsView />);

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search the songs' }), 'muse', {
      delay: null,
    });

    await waitFor(() => {
      expect(asked(fetchMock).some((url) => url.includes('q=muse'))).toBe(true);
    });

    await userEvent.click(screen.getByRole('button', { name: /Sort the songs/ }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Year' }));

    await waitFor(() => {
      expect(asked(fetchMock).some((url) => /sort=year&order=desc/u.test(url))).toBe(true);
    });
  });

  it('says so where no song matches', async () => {
    vi.stubGlobal('fetch', answers({ tracks: [], total: 0, totalSeconds: 0 }));

    renderInAnAddress(<SongsView />);

    expect(await screen.findByText('No songs match')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play' })).toBeDisabled();
  });

  it('says so where the songs could not be read', async () => {
    vi.stubGlobal('fetch', answerMusicRequests({ '/api/music/songs': { status: 500, body: {} } }));

    renderInAnAddress(<SongsView />);

    expect(await screen.findByText(/^The songs could not be read\./u)).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SongsView.displayName).toBe('SongsView');
  });
});
