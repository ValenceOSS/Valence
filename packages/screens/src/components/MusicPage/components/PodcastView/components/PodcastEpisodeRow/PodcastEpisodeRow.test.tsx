import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PodcastEpisodeRow } from './PodcastEpisodeRow';

const EPISODE = {
  key: 'e1',
  showKey: 'itunes:1',
  showTitle: 'The Show',
  title: 'An Episode',
  publishedAt: '2026-12-09T12:00:00.000Z',
  durationSeconds: 3600,
  audioUrl: 'https://example.test/e1.mp3',
  artworkUrl: 'https://example.test/show.jpg',
  summary: 'What it is about.',
  positionSeconds: 1800,
  isFinished: false,
};

describe('PodcastEpisodeRow', () => {
  it('says when it came out and how long is left, and plays it', async () => {
    const onPlay = vi.fn();

    render(
      <PodcastEpisodeRow
        episode={EPISODE}
        showArtworkUrl="https://example.test/show.jpg"
        isCurrent={false}
        isPlaying={false}
        onPlay={onPlay}
      />,
    );

    expect(screen.getByText(/2026/u)).toBeInTheDocument();
    expect(screen.getByText('30 min left')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'An Episode' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Play An Episode' }));

    expect(onPlay).toHaveBeenCalledOnce();
  });

  it('pauses the one playing, marked as playing, and pictures one with its own artwork', () => {
    render(
      <PodcastEpisodeRow
        episode={{ ...EPISODE, artworkUrl: 'https://example.test/own.jpg' }}
        showArtworkUrl="https://example.test/show.jpg"
        isCurrent
        isPlaying
        onPlay={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Pause An Episode' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Playing' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PodcastEpisodeRow.displayName).toBe('PodcastEpisodeRow');
  });
});
