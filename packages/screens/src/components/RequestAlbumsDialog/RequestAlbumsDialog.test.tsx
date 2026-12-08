import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { RequestAlbumsDialog } from './RequestAlbumsDialog';
import type { MissingAlbum } from '@ValenceContracts/schemas/MissingAlbums';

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

const show = (albums: MissingAlbum[] | undefined) =>
  renderInAnAddress(
    <RequestAlbumsDialog
      title="Request missing songs"
      detail="Asks for the albums."
      name="Mix"
      albums={albums}
      isMatching={false}
      failure={null}
      isOpen
      onClose={vi.fn()}
    />,
  );

beforeEach(() => {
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

  it('sets a display name so devtools can identify it', () => {
    expect(RequestAlbumsDialog.displayName).toBe('RequestAlbumsDialog');
  });
});
