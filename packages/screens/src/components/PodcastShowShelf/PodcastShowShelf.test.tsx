import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { PodcastShowShelf } from './PodcastShowShelf';

const SHOW = {
  key: 'itunes:1',
  title: 'The Show',
  author: 'Somebody',
  artworkUrl: 'https://example.test/art.jpg',
  feedUrl: null,
  genre: 'News',
  isFollowed: false,
};

describe('PodcastShowShelf', () => {
  it('shelves shows under a heading, and opens one when chosen', async () => {
    renderInAnAddress(
      <PodcastShowShelf
        heading="Top podcasts"
        shows={[SHOW, { ...SHOW, key: 'itunes:2', title: 'Other', author: null, artworkUrl: null }]}
        layout="grid"
        action={<span>more</span>}
      />,
    );

    expect(screen.getByRole('region', { name: 'Top podcasts' })).toBeInTheDocument();
    expect(screen.getByText('News')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^The Show/ }));

    expect(window.location.search).toContain('podcast');
  });

  it('draws nothing with no shows', () => {
    const { container } = renderInAnAddress(<PodcastShowShelf heading="None" shows={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PodcastShowShelf.displayName).toBe('PodcastShowShelf');
  });
});
