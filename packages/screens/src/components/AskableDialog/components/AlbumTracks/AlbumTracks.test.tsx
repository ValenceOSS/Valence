import { render, screen, within } from '@testing-library/react';
import { forgetThePreviewPlayer } from '@ValenceClient/music/thePreviewPlayer';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AlbumTracks } from './AlbumTracks';

describe('AlbumTracks', () => {
  it('lists the songs in order with how long each runs, and the label beneath', () => {
    render(
      <AlbumTracks
        tracks={[
          { disc: 1, number: 1, title: 'Taste', seconds: 157 },
          { disc: 1, number: 2, title: 'Espresso', seconds: 175 },
        ]}
        label="Island Records"
        artist="Sabrina Carpenter"
      />,
    );

    const [taste, espresso] = screen.getAllByRole('listitem');

    expect(taste).toHaveTextContent('1TasteSabrina Carpenter · Not in your library2:37');
    expect(espresso).toHaveTextContent('2EspressoSabrina Carpenter · Not in your library2:55');
    expect(screen.getByText('Island Records')).toBeInTheDocument();
    expect(screen.queryByText(/Disc/)).toBeNull();
  });

  it('splits an album of several discs by disc, and leaves out a length nobody knows', () => {
    render(
      <AlbumTracks
        tracks={[
          { disc: 1, number: 1, title: 'In the Flesh?', seconds: 199 },
          { disc: 2, number: 1, title: 'Hey You', seconds: null },
        ]}
        label={null}
        artist="Pink Floyd"
      />,
    );

    expect(screen.getByText('Disc 1')).toBeInTheDocument();
    expect(screen.getByText('Disc 2')).toBeInTheDocument();
    expect(
      within(screen.getAllByRole('list')[1] ?? document.body).getByRole('listitem'),
    ).toHaveTextContent(/^1Hey YouPink Floyd · Not in your library$/);
  });

  it('names who the album is by under each song with a word that it is not in the library, and opens them when their name is pressed', async () => {
    const onArtist = vi.fn();
    render(
      <AlbumTracks
        tracks={[
          { disc: 1, number: 1, title: 'Better Days', seconds: 173 },
          { disc: 1, number: 2, title: 'Insecure', seconds: 195 },
        ]}
        label={null}
        artist="Tom Misch"
        onArtist={onArtist}
      />,
    );

    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent(
      '1Better DaysTom Misch · Not in your library2:53',
    );

    await userEvent.click(screen.getAllByRole('button', { name: 'Tom Misch' })[1] ?? document.body);

    expect(onArtist).toHaveBeenCalledTimes(1);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AlbumTracks.displayName).toBe('AlbumTracks');
  });

  it('offers a preview of each song Apple Music has one of, and none of the rest', () => {
    forgetThePreviewPlayer();
    installPlatform(
      aFakePlatform({
        previewAudio: () => ({
          src: '',
          currentTime: 0,
          duration: Number.NaN,
          paused: true,
          play: () => Promise.resolve(),
          pause: () => {},
          addEventListener: () => {},
        }),
      }),
    );
    render(
      <AlbumTracks
        tracks={[
          { disc: 1, number: 1, title: 'Glue', seconds: 268, previewUrl: '/preview/glue' },
          { disc: 1, number: 2, title: 'Vale', seconds: 300, previewUrl: null },
        ]}
        label={null}
        artist="Sigur Rós"
      />,
    );

    expect(screen.getByRole('button', { name: 'Play a preview of Glue' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Play a preview of Vale' })).toBeNull();

    forgetThePreviewPlayer();
  });

  it('requests a song on its own from its row, where somebody may', async () => {
    const onRequest = vi.fn();
    const espresso = { disc: 1, number: 2, title: 'Espresso', seconds: 175 };

    render(
      <AlbumTracks
        tracks={[{ disc: 1, number: 1, title: 'Taste', seconds: 157 }, espresso]}
        label={null}
        artist="Sabrina Carpenter"
        onRequest={onRequest}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Request Espresso' }));

    expect(onRequest).toHaveBeenCalledWith(espresso);
  });

  it('offers no request where nobody may ask for a song', () => {
    render(
      <AlbumTracks
        tracks={[{ disc: 1, number: 1, title: 'Taste', seconds: 157 }]}
        label={null}
        artist="Sabrina Carpenter"
      />,
    );

    expect(screen.queryByRole('button', { name: /Request/u })).not.toBeInTheDocument();
  });
});
