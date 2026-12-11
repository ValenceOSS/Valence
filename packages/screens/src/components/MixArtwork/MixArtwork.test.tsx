import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { MixArtwork } from './MixArtwork';
import type { MixArtworkProps } from './MixArtwork.types';

const MIX: MixArtworkProps['mix'] = {
  id: 'genre-indie',
  kind: 'genre',
  title: 'Indie Mix',
  faces: [],
  coverAlbumIds: [],
  coverUrls: [],
};

beforeEach(() => {
  vi.stubGlobal('fetch', answerMusicRequests());
});

describe('MixArtwork', () => {
  it('draws the mix under its title', () => {
    renderInAnAddress(<MixArtwork mix={MIX} />);

    expect(screen.getByRole('img', { name: 'Indie Mix' })).toBeInTheDocument();
  });

  it('marks a mix that reaches beyond the library with one more glyph than one that does not', () => {
    const { container: kept } = renderInAnAddress(<MixArtwork mix={MIX} />);
    const { container: beyond } = renderInAnAddress(<MixArtwork mix={MIX} reachesBeyond />);

    expect(beyond.querySelectorAll('.valence-icon')).toHaveLength(
      kept.querySelectorAll('.valence-icon').length + 1,
    );
  });

  it('says mix in the top corner of a mix that is not a station', () => {
    renderInAnAddress(<MixArtwork mix={MIX} />);

    expect(screen.getByText('Mix')).toBeInTheDocument();
    expect(screen.queryByText('Radio')).not.toBeInTheDocument();
  });

  it('leaves the word mix off the end of its name, since its corner says it', () => {
    renderInAnAddress(<MixArtwork mix={{ ...MIX, title: 'Hip-Hop Mix' }} />);

    expect(screen.getByText('Hip-Hop')).toBeInTheDocument();
    expect(screen.queryByText('Hip-Hop Mix')).not.toBeInTheDocument();
  });

  it('says radio on a station and draws its artists side by side', () => {
    renderInAnAddress(
      <MixArtwork
        mix={{
          ...MIX,
          id: 'station-taylor',
          kind: 'station',
          title: 'Taylor Swift Radio',
          faces: [
            { id: 'a', name: 'Taylor Swift', pictureUrl: null, albumId: 'x' },
            { id: 'b', name: 'Paramore', pictureUrl: null, albumId: 'y' },
            { id: 'c', name: 'Radiohead', pictureUrl: null, albumId: 'z' },
          ],
        }}
      />,
    );

    expect(screen.getByText('Radio')).toBeInTheDocument();
    expect(screen.getByText('Taylor Swift')).toBeInTheDocument();
    expect(screen.queryByText('Taylor Swift Radio')).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Paramore' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Radiohead' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MixArtwork.displayName).toBe('MixArtwork');
  });
});
