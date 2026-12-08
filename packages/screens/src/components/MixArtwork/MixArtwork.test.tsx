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

  it('sets a display name so devtools can identify it', () => {
    expect(MixArtwork.displayName).toBe('MixArtwork');
  });
});
