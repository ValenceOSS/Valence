import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { RequestAlbumsDialog } from './RequestAlbumsDialog';
import type { MissingAlbum } from '@ValenceContracts/schemas/MissingAlbums';

const maySongs = vi.hoisted(() => ({ is: false }));
const askForEverySong = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/requests/useMayRequestSongs', () => ({
  useMayRequestSongs: () => maySongs.is,
}));

vi.mock('@ValenceClient/requests/askForEverySong', () => ({ askForEverySong }));

const SONGS = [
  {
    key: 'one',
    song: { title: 'Cruel Summer', artist: 'Taylor Swift', album: 'Lover', releaseId: null },
    coverUrl: null,
  },
  {
    key: 'two',
    song: { title: 'The Archer', artist: 'Taylor Swift', album: 'Lover', releaseId: null },
    coverUrl: null,
  },
];

const ALBUM: MissingAlbum = {
  key: 'a',
  title: 'Lover',
  artist: 'Taylor Swift',
  coverUrl: null,
  songCount: 3,
  isMatched: true,
  found: {
    kind: 'album',
    id: '00000000-0000-4000-8000-00000000c0a5',
    title: 'Lover',
    subtitle: 'Taylor Swift',
    year: 2019,
    overview: null,
    posterUrl: null,
    standing: { status: 'askable', mediaId: null, requestId: null, requestState: null },
  },
};

const show = (albums: MissingAlbum[] | undefined, onClose = vi.fn()) =>
  renderInAnAddress(
    <RequestAlbumsDialog
      title="Request missing songs"
      detail="Asks for the albums."
      albums={albums}
      songs={SONGS}
      isMatching={false}
      failure={null}
      isOpen
      onClose={onClose}
    />,
  );

beforeEach(() => {
  maySongs.is = false;
  askForEverySong.mockReset();
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(Response.json({ choices: [], forcedId: null }))),
  );
});

describe('RequestAlbumsDialog', () => {
  it('requests nothing once every album is switched off', async () => {
    show([ALBUM]);

    await userEvent.click(screen.getByRole('switch', { name: 'Request Lover' }));

    expect(screen.getByRole('switch', { name: 'Request Lover' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: /Request 0 albums/ })).toBeDisabled();
  });

  it('says it is looking while the albums are first being read', () => {
    show(undefined);

    expect(screen.getAllByRole('status').length).toBeGreaterThan(0);
  });

  it('offers only the albums where the server cannot fetch a song on its own', () => {
    show([ALBUM]);

    expect(screen.queryByRole('button', { name: 'Songs' })).not.toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Request Lover' })).toBeInTheDocument();
  });

  it('offers the songs first where it can, and asks for those switched on', async () => {
    const onClose = vi.fn();

    maySongs.is = true;
    askForEverySong.mockResolvedValue({ asked: 1, refused: 0, notAlone: [] });
    show([ALBUM], onClose);

    expect(screen.getByRole('button', { name: 'Songs' })).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByRole('switch', { name: 'Request The Archer' }));
    await userEvent.click(screen.getByRole('button', { name: /Request 1 song$/u }));

    expect(askForEverySong).toHaveBeenCalledWith([SONGS[0]?.song], expect.any(Function));
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  it('turns to the albums when songs cannot be found on their own, and says how many', async () => {
    const onClose = vi.fn();

    maySongs.is = true;
    askForEverySong.mockResolvedValue({ asked: 1, refused: 0, notAlone: [SONGS[1]?.song] });
    show([ALBUM], onClose);

    await userEvent.click(screen.getByRole('button', { name: /Request 2 songs$/u }));

    expect(
      await screen.findByText('1 song can’t be found on its own. Request its album instead.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Request Lover' })).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RequestAlbumsDialog.displayName).toBe('RequestAlbumsDialog');
  });
});
