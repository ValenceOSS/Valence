import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { aFakeMusicPlayer } from '@ValenceClient/testing/aFakeMusicPlayer';
import { aTrack } from '@ValenceClient/testing/aTrack';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { MixView } from './MixView';

vi.mock('@ValenceClient/requests/useMayRequestMusic', () => ({ useMayRequestMusic: () => true }));

vi.mock('@ValenceClient/music/theMusicPlayer', () => ({
  theMusicPlayer: () => fake.player,
}));

let fake = aFakeMusicPlayer();

const MIX = {
  id: 'decade-2020',
  kind: 'decade',
  title: '2020s Mix',
  detail: 'Music from the 2020s',
  trackCount: 2,
  coverAlbumIds: [],
  faces: [],
  tracks: [aTrack(1), aTrack(2)],
};

beforeEach(() => {
  fake = aFakeMusicPlayer();
});

describe('MixView', () => {
  it('lists a mix’s songs under its name, made by Valence, and plays them', async () => {
    vi.stubGlobal('fetch', answerMusicRequests({ '/api/music/mixes/decade-2020': MIX }));

    renderInAnAddress(<MixView mixId="decade-2020" />);

    expect(await screen.findByRole('list', { name: '2020s Mix' })).toBeInTheDocument();
    expect(screen.getByText('Made by Valence')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Play' }));

    expect(fake.player.play).toHaveBeenCalledWith([aTrack(1), aTrack(2)], 0, {
      source: { kind: 'tracks', id: 'decade-2020', name: '2020s Mix', isMix: true },
      isOrdered: false,
    });
  });

  it('shuffles a mix', async () => {
    vi.stubGlobal('fetch', answerMusicRequests({ '/api/music/mixes/decade-2020': MIX }));

    renderInAnAddress(<MixView mixId="decade-2020" />);

    await screen.findByRole('list', { name: '2020s Mix' });
    await userEvent.click(screen.getByRole('button', { name: 'Shuffle' }));

    expect(fake.player.play).toHaveBeenCalledWith(
      MIX.tracks,
      expect.any(Number),
      expect.objectContaining({ isShuffled: true }),
    );
  });

  it('says a missing song somebody asked for already is requested, and asks only for the rest', async () => {
    const lacked = { coverUrl: null, before: 2 };

    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/music/mixes/decade-2020': {
          ...MIX,
          suggested: [
            { ...lacked, title: 'Low Tide', artist: 'Someones', album: 'Tides', isRequested: true },
            { ...lacked, title: 'High Noon', artist: 'Someones', album: 'Noons' },
          ],
        },
      }),
    );

    renderInAnAddress(<MixView mixId="decade-2020" />);

    expect(await screen.findByText('Requested')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Request the album Low Tide is on' }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Request the missing songs' }));

    expect(await screen.findByRole('dialog', { name: 'Request its album' })).toHaveTextContent(
      'High Noon by Someones',
    );
  });

  it('says there is no such mix where one from another day is asked for', async () => {
    vi.stubGlobal('fetch', answerMusicRequests());

    renderInAnAddress(<MixView mixId="decade-1950" />);

    expect(await screen.findByRole('alert')).toHaveTextContent('There’s no such mix today.');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MixView.displayName).toBe('MixView');
  });
});
