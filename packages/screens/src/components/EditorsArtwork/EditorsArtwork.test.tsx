import { screen, waitFor } from '@testing-library/react';
import { renderWithAnswers } from '@ValenceScreens/testing/renderWithAnswers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EditorsPlaylist } from '@ValenceContracts/schemas/MusicEditors';
import { catalogueArtistPictureUrl } from '@ValenceClient/music/catalogueArtistPictureUrl';
import { EditorsArtwork } from './EditorsArtwork';

const PLAYLIST: EditorsPlaylist = {
  id: 'apple:pl.1',
  url: 'https://music.apple.com/gb/playlist/x/pl.1',
  title: 'Christmas Hits',
  curator: null,
  coverUrl: null,
  source: 'apple',
  leadArtist: 'Mariah Carey',
  chart: null,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('EditorsArtwork', () => {
  it('draws a playlist as a mix with its lead artist’s picture', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(null, { status: 200 }))),
    );
    const { container } = renderWithAnswers(<EditorsArtwork playlist={PLAYLIST} />);

    expect(screen.getAllByText('Christmas Hits').length).toBeGreaterThan(0);
    await waitFor(() => {
      expect(container.innerHTML).toContain(catalogueArtistPictureUrl('Mariah Carey'));
    });
  });

  it('draws a chart as its country’s flag', () => {
    const { container } = renderWithAnswers(
      <EditorsArtwork
        playlist={{
          ...PLAYLIST,
          title: 'Top 100: UK',
          chart: { size: 100, place: 'UK', country: 'GB', isCity: false },
        }}
      />,
    );

    expect(container.innerHTML).toContain('/api/music/editors/flags/GB');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(EditorsArtwork.displayName).toBe('EditorsArtwork');
  });
});
