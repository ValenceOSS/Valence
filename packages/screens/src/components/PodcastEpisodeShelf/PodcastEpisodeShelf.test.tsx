import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { PodcastEpisodeShelf } from './PodcastEpisodeShelf';
import type { PodcastEpisode } from '@ValenceContracts/schemas/Podcast';

const play = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/podcasts/usePlayEpisode', () => ({ usePlayEpisode: () => play }));

const EPISODE: PodcastEpisode = {
  key: 'e1',
  showKey: 'itunes:1',
  showTitle: 'The Show',
  title: 'An Episode',
  publishedAt: null,
  durationSeconds: 3600,
  audioUrl: 'https://example.test/e1.mp3',
  artworkUrl: 'https://example.test/art.jpg',
  summary: null,
  positionSeconds: 1800,
  isFinished: false,
};

describe('PodcastEpisodeShelf', () => {
  it('shelves episodes with how far through each is, and plays one when chosen', async () => {
    renderInAnAddress(
      <PodcastEpisodeShelf
        heading="Continue listening"
        episodes={[
          EPISODE,
          { ...EPISODE, key: 'e2', title: 'Fresh', positionSeconds: 0, artworkUrl: null },
        ]}
      />,
    );

    expect(screen.getByRole('region', { name: 'Continue listening' })).toBeInTheDocument();
    expect(screen.getByText('The Show · 30 min left')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^An Episode/ }));

    expect(play).toHaveBeenCalledWith(EPISODE);
  });

  it('draws nothing with no episodes', () => {
    const { container } = renderInAnAddress(<PodcastEpisodeShelf heading="None" episodes={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PodcastEpisodeShelf.displayName).toBe('PodcastEpisodeShelf');
  });
});
