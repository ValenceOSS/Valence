import { render, userEvent } from '@testing-library/react-native';
import { AEpisodeRow } from '@ValenceMobile/components/AEpisodeRow/AEpisodeRow';
import type { PodcastEpisode } from '@ValenceContracts/schemas/Podcast';

const EPISODE: PodcastEpisode = {
  key: 'e1',
  showKey: 'itunes:1',
  showTitle: 'The Show',
  title: 'An Episode',
  publishedAt: null,
  durationSeconds: 3600,
  audioUrl: 'https://example.test/e1.mp3',
  artworkUrl: null,
  summary: null,
  positionSeconds: 0,
  isFinished: false,
};

describe('AEpisodeRow', () => {
  it('names an episode, its show and its length, and plays it when pressed', async () => {
    const onPlay = jest.fn();
    const drawn = await render(<AEpisodeRow episode={EPISODE} namesShow onPlay={onPlay} />);

    expect(drawn.getByText('An Episode')).toBeTruthy();
    expect(drawn.getByText('The Show · 60 min')).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Play An Episode' }));

    expect(onPlay).toHaveBeenCalledWith(EPISODE);
  });

  it('leaves the show out where it is already plain', async () => {
    const drawn = await render(
      <AEpisodeRow episode={EPISODE} namesShow={false} onPlay={jest.fn()} />,
    );

    expect(drawn.getByText('60 min')).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AEpisodeRow.displayName).toBe('AEpisodeRow');
  });
});
