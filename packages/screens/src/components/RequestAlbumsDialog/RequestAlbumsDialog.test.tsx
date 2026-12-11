import { act, screen, waitFor } from '@testing-library/react';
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
    albumKey: 'a',
  },
  {
    key: 'two',
    song: { title: 'The Archer', artist: 'Taylor Swift', album: 'Lover', releaseId: null },
    coverUrl: null,
    albumKey: 'a',
  },
  {
    key: 'three',
    song: { title: 'Willow', artist: 'Taylor Swift', album: 'Evermore', releaseId: null },
    coverUrl: null,
    albumKey: 'b',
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

const OTHER_ALBUM: MissingAlbum = {
  ...ALBUM,
  key: 'b',
  title: 'Evermore',
  found: ALBUM.found === null ? null : { ...ALBUM.found, id: 'evermore', title: 'Evermore' },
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
    await userEvent.click(screen.getByRole('button', { name: /Request 2 songs$/u }));

    expect(askForEverySong).toHaveBeenCalledWith(
      [SONGS[0]?.song, SONGS[2]?.song],
      expect.any(Function),
    );
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  it('turns to the albums when songs cannot be found on their own, switching on only theirs', async () => {
    const onClose = vi.fn();

    maySongs.is = true;
    askForEverySong.mockResolvedValue({ asked: 2, refused: 0, notAlone: [SONGS[1]?.song] });
    show([ALBUM, OTHER_ALBUM], onClose);

    await userEvent.click(screen.getByRole('button', { name: /Request 3 songs$/u }));

    expect(
      await screen.findByText('1 song can’t be found on its own. Request its album instead.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Request Lover' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Request Evermore' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: /Request 1 album$/u })).toBeEnabled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('holds the choice and the albums still while the songs are being asked for', async () => {
    let finish: (outcome: { asked: number; refused: number; notAlone: [] }) => void = () => {};

    let progress: (done: number) => void = () => {};

    maySongs.is = true;
    askForEverySong.mockImplementation(
      (_songs: readonly object[], onProgress: (done: number) => void) =>
        new Promise((resolve) => {
          progress = onProgress;
          finish = resolve;
        }),
    );
    show([ALBUM]);

    await userEvent.click(screen.getByRole('button', { name: /Request 3 songs$/u }));

    expect(screen.getByRole('button', { name: 'Whole albums' })).toBeDisabled();
    expect(screen.getByText('Requesting song 1 of 3…')).toBeInTheDocument();

    act(() => {
      progress(1);
    });

    expect(screen.getByText('Requesting song 2 of 3…')).toBeInTheDocument();

    act(() => {
      progress(3);
    });

    expect(screen.getByText('Requesting song 3 of 3…')).toBeInTheDocument();

    finish({ asked: 3, refused: 0, notAlone: [] });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Whole albums' })).toBeEnabled();
    });
  });

  it('puts every choice back as it was once closed', async () => {
    maySongs.is = true;
    askForEverySong.mockResolvedValue({ asked: 0, refused: 0, notAlone: [SONGS[0]?.song] });
    show([ALBUM, OTHER_ALBUM]);

    await userEvent.click(screen.getByRole('switch', { name: 'Request Willow' }));
    await userEvent.click(screen.getByRole('button', { name: /Request 2 songs$/u }));
    await screen.findByText('1 song can’t be found on its own. Request its album instead.');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByRole('button', { name: 'Songs' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('switch', { name: 'Request Willow' })).toBeChecked();

    await userEvent.click(screen.getByRole('button', { name: 'Whole albums' }));

    expect(
      screen.queryByText('1 song can’t be found on its own. Request its album instead.'),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Request Evermore' })).toBeChecked();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RequestAlbumsDialog.displayName).toBe('RequestAlbumsDialog');
  });
});
