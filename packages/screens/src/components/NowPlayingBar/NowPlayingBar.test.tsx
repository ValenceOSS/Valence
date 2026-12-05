import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startQueue } from '@ValenceClient/music/playQueue';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { aFakeMusicPlayer } from '@ValenceClient/testing/aFakeMusicPlayer';
import { aTrack } from '@ValenceClient/testing/aTrack';
import { setMusicPanel } from '@ValenceScreens/music/musicPanel';
import { setMusicImmersive } from '@ValenceScreens/music/musicImmersive';
import { setListeningParty } from '@ValenceClient/party/listeningParty';
import type { ListeningParty } from '@ValenceClient/party/listeningParty';
import { NowPlayingBar } from './NowPlayingBar';

const favourites = vi.hoisted(() => ({ fetchFavourites: vi.fn(), setFavourite: vi.fn() }));

const devices = vi.hoisted(() => ({
  fetchMusicDevices: vi.fn(),
  reportNowPlaying: vi.fn(),
  sendMusicCommand: vi.fn(),
}));

vi.mock('@ValenceClient/library/fetchFavourites', () => favourites);

vi.mock('@ValenceClient/music/musicDevices', () => devices);

const TRACK = aTrack(1);

const playing = (overrides = {}) =>
  aFakeMusicPlayer({
    queue: startQueue([TRACK, aTrack(2)], 0),
    current: TRACK,
    isPlaying: true,
    positionSeconds: 65,
    durationSeconds: 201,
    ...overrides,
  });

beforeEach(() => {
  favourites.fetchFavourites.mockResolvedValue([]);
  favourites.setFavourite.mockResolvedValue(true);
  devices.fetchMusicDevices.mockResolvedValue([]);
  setMusicPanel(null);
  setListeningParty(null);
  window.history.pushState(null, '', '/music');
});

afterEach(() => {
  window.history.pushState(null, '', '/');
});

const inAParty = (overrides: Partial<ListeningParty> = {}): ListeningParty => ({
  party: {
    id: 'p1',
    kind: 'listen',
    mediaId: TRACK.id,
    createdAtMs: 0,
    everyoneMaySeek: false,
    everyoneMayPlayPause: false,
    hasPassword: false,
    isPlaying: true,
    isHeld: false,
    members: [],
    timekeeperId: null,
    chatIsOn: false,
  },
  hostName: 'Dan',
  mayChoose: false,
  mayPlayPause: false,
  maySeek: false,
  send: vi.fn(),
  ...overrides,
});

describe('NowPlayingBar', () => {
  it('is not there while nothing is playing, off the music page', () => {
    window.history.pushState(null, '', '/');

    renderInAnAddress(<NowPlayingBar player={aFakeMusicPlayer().player} />);

    expect(screen.queryByRole('region', { name: 'Now playing' })).not.toBeInTheDocument();
  });

  it('is there on the music page even while nothing is playing, with every control at rest', () => {
    renderInAnAddress(<NowPlayingBar player={aFakeMusicPlayer().player} />);

    expect(screen.getByRole('region', { name: 'Now playing' })).toBeInTheDocument();
    expect(screen.getAllByText('Nothing is playing').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Play' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
  });

  it('shrinks to a corner away from the music page while something is playing', () => {
    window.history.pushState(null, '', '/');

    renderInAnAddress(<NowPlayingBar player={playing().player} />);

    expect(screen.queryByRole('region', { name: 'Now playing' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open Track 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  });

  it('pauses from the corner without leaving the page', async () => {
    const actor = userEvent.setup();
    const music = playing();

    window.history.pushState(null, '', '/');

    renderInAnAddress(<NowPlayingBar player={music.player} />);

    await actor.click(screen.getByRole('button', { name: 'Pause' }));

    expect(music.player.pause).toHaveBeenCalled();
  });

  it('takes somebody to the audio pages from the corner', async () => {
    const actor = userEvent.setup();

    window.history.pushState(null, '', '/');

    renderInAnAddress(<NowPlayingBar player={playing().player} />);

    await actor.click(screen.getByRole('button', { name: 'Open Track 1' }));

    expect(window.location.pathname).toBe('/audio');
  });

  it('carries the lyrics, queue and devices in a menu for a screen with no room for their buttons', async () => {
    renderInAnAddress(<NowPlayingBar player={playing().player} />);

    await userEvent.click(screen.getByRole('button', { name: 'More music controls' }));

    expect(await screen.findByRole('menuitem', { name: /Queue/ })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Play on another device/ })).toBeInTheDocument();
  });

  it('says what is playing, who it is by, and how far through it is', () => {
    renderInAnAddress(<NowPlayingBar player={playing().player} />);

    expect(screen.getByRole('region', { name: 'Now playing' })).toBeInTheDocument();
    expect(screen.getByText('Track 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sleep Token' })).toBeInTheDocument();
    expect(screen.getByText('1:05')).toBeInTheDocument();
    expect(screen.getByText('3:21')).toBeInTheDocument();
  });

  it('pauses, skips and goes back', async () => {
    const { player } = playing();

    renderInAnAddress(<NowPlayingBar player={player} />);

    await userEvent.click(screen.getByRole('button', { name: 'Pause' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }));

    expect(player.pause).toHaveBeenCalled();
    expect(player.next).toHaveBeenCalled();
    expect(player.previous).toHaveBeenCalled();
  });

  it('shuffles and repeats', async () => {
    const { player } = playing();

    renderInAnAddress(<NowPlayingBar player={player} />);

    await userEvent.click(screen.getByRole('button', { name: 'Shuffle' }));
    await userEvent.click(screen.getByRole('button', { name: 'Repeat all' }));

    expect(player.cycleShuffle).toHaveBeenCalled();
    expect(player.cycleRepeat).toHaveBeenCalled();
  });

  it('will not shuffle or repeat a queue whose order means something', () => {
    const { player } = playing({ queue: startQueue([TRACK], 0, { isOrdered: true }) });

    renderInAnAddress(<NowPlayingBar player={player} />);

    expect(screen.getByRole('button', { name: 'Shuffle' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Repeat all' })).toBeDisabled();
  });

  it('likes the song playing', async () => {
    renderInAnAddress(<NowPlayingBar player={playing().player} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Like Track 1' }));

    await waitFor(() => {
      expect(favourites.setFavourite).toHaveBeenCalledWith(TRACK.id, true);
    });
  });

  it('says which quality is streaming', () => {
    renderInAnAddress(<NowPlayingBar player={playing({ playingQuality: 'high' }).player} />);

    expect(screen.getByText('High')).toBeInTheDocument();
  });

  it('evens songs out to one loudness, and fades one into the next, as chosen', async () => {
    const { player } = playing();

    renderInAnAddress(<NowPlayingBar player={player} />);

    await userEvent.click(screen.getByRole('button', { name: 'Streaming quality' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /Whole albums/ }));

    expect(player.setLevelling).toHaveBeenCalledWith('album');

    await userEvent.click(screen.getByRole('button', { name: 'Streaming quality' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /4 seconds/ }));

    expect(player.setCrossfade).toHaveBeenCalledWith(4);
  });

  it('mutes', async () => {
    const { player } = playing();

    renderInAnAddress(<NowPlayingBar player={player} />);

    await userEvent.click(screen.getByRole('button', { name: 'Mute' }));

    expect(player.toggleMute).toHaveBeenCalled();
  });

  it('pauses the other device by what that device says it is doing, not this one', async () => {
    devices.fetchMusicDevices.mockResolvedValue([
      {
        clientId: 'phone',
        label: 'iPhone',
        nowPlaying: {
          trackId: TRACK.id,
          title: 'Track 1',
          artists: ['Sleep Token'],
          albumId: TRACK.album.id,
          hasArtwork: true,
          positionSeconds: 10,
          durationSeconds: 201,
          isPlaying: true,
          volume: 0.8,
          reportedAtMs: Date.now(),
        },
      },
    ]);

    const { player } = playing({
      isPlaying: false,
      remote: { clientId: 'phone', label: 'iPhone' },
    });

    renderInAnAddress(<NowPlayingBar player={player} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Pause' }));

    expect(player.pause).toHaveBeenCalled();
    expect(player.resume).not.toHaveBeenCalled();
  });

  it('says which device it is playing on while controlling another', () => {
    renderInAnAddress(
      <NowPlayingBar player={playing({ remote: { clientId: 'phone', label: 'iPhone' } }).player} />,
    );

    expect(screen.getByText('Playing on iPhone')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(NowPlayingBar.displayName).toBe('NowPlayingBar');
  });

  describe("in somebody else's listening party", () => {
    it('says whose music it is and leaves the song to them', () => {
      setListeningParty(inAParty());

      renderInAnAddress(<NowPlayingBar player={playing().player} />);

      expect(screen.getByText('Listening along with Dan')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Pause' })).toBeDisabled();
      expect(screen.getByRole('slider', { name: 'Song position' })).toHaveAttribute(
        'data-disabled',
      );
    });

    it('keeps the volume with whoever is listening', async () => {
      setListeningParty(inAParty());

      const { player } = playing();

      renderInAnAddress(<NowPlayingBar player={player} />);

      await userEvent.click(screen.getByRole('button', { name: 'Mute' }));

      expect(player.toggleMute).toHaveBeenCalled();
    });

    it('asks the party to pause where the host has let everybody', async () => {
      const party = inAParty({ mayPlayPause: true });

      setListeningParty(party);

      const { player } = playing();

      renderInAnAddress(<NowPlayingBar player={player} />);

      await userEvent.click(screen.getByRole('button', { name: 'Pause' }));

      expect(party.send).toHaveBeenCalledWith({ kind: 'pause', atSeconds: 65 });
      expect(player.pause).not.toHaveBeenCalled();
    });

    it('lets a listener press play to join in when the music did not start on its own', async () => {
      setListeningParty(inAParty());

      const { player } = playing({ isPlaying: false });

      renderInAnAddress(<NowPlayingBar player={player} />);

      await userEvent.click(screen.getByRole('button', { name: 'Play' }));

      expect(player.resume).toHaveBeenCalled();
    });
  });

  it('says so while hosting a listening party', () => {
    setListeningParty(inAParty({ mayChoose: true, mayPlayPause: true, maySeek: true }));

    renderInAnAddress(<NowPlayingBar player={playing().player} />);

    expect(screen.getByText(/Hosting a listening party/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
  });

  it('opens the listening party beside the music', async () => {
    renderInAnAddress(<NowPlayingBar player={playing().player} />);

    await userEvent.click(screen.getByRole('button', { name: 'Listening party' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Listening party' })).toHaveClass('text-text');
    });
  });

  it('opens the immersive view from the cover, and steps aside while it is open', async () => {
    renderInAnAddress(<NowPlayingBar player={playing().player} />);

    await userEvent.click(screen.getByRole('button', { name: 'Open the immersive view' }));

    await waitFor(() => {
      expect(screen.queryByRole('region', { name: 'Now playing' })).not.toBeInTheDocument();
    });

    act(() => {
      setMusicImmersive(false);
    });

    expect(await screen.findByRole('region', { name: 'Now playing' })).toBeInTheDocument();
  });
});
