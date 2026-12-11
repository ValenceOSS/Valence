import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { someRecentlyPlayed } from '@ValenceScreens/testing/someRecentlyPlayed';
import { RecentlyPlayedArtwork } from './RecentlyPlayedArtwork';

describe('RecentlyPlayedArtwork', () => {
  it('pictures liked songs by a heart, named for them', () => {
    const liked = someRecentlyPlayed().find((item) => item.kind === 'liked');

    if (liked === undefined) {
      throw new Error('There are no liked songs to picture.');
    }

    render(<RecentlyPlayedArtwork item={liked} />);

    expect(screen.getByRole('img', { name: 'Liked Songs' })).toBeInTheDocument();
  });

  it('pictures an album by its cover', () => {
    const album = someRecentlyPlayed().find((item) => item.kind === 'album');

    if (album === undefined) {
      throw new Error('There is no album to picture.');
    }

    const { container } = render(<RecentlyPlayedArtwork item={album} />);

    expect(container.innerHTML).toContain('00000000-0000-4000-8000-00000000a1b1');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RecentlyPlayedArtwork.displayName).toBe('RecentlyPlayedArtwork');
  });
});
