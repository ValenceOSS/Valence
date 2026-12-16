import { render, userEvent } from '@testing-library/react-native';
import { z } from 'zod';
import { RoundCard } from '@ValenceTv/components/RoundCard/RoundCard';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';

const EPISODE: MediaSummary = {
  id: '00000000-0000-4000-8000-000000000001',
  libraryId: '00000000-0000-4000-8000-000000000002',
  title: 'The First One',
  year: 2021,
  durationSeconds: 600,
  width: 1920,
  height: 1080,
  videoCodec: 'hevc',
  videoRange: 'SDR',
  addedAt: '2026-09-23T00:00:00.000Z',
  hasPoster: true,
  hasBackdrop: true,
  hasLogo: true,
  seriesId: 'garden',
  seriesTitle: 'Garden Friends',
  seasonNumber: 1,
  episodeNumber: 1,
};

const SourceSchema = z.array(z.object({ uri: z.string() }));

type Drawn = Awaited<ReturnType<typeof render>>;

const picturesIn = (drawn: Drawn): string[] =>
  (drawn.root?.queryAll((node) => node.type === 'ViewManagerAdapter_ExpoImage') ?? []).flatMap(
    (node) => SourceSchema.parse(node.props.source).map((source) => source.uri),
  );

describe('RoundCard', () => {
  it('is named for its programme and hands the episode back when chosen', async () => {
    const onPress = jest.fn();
    const drawn = await render(<RoundCard media={EPISODE} onPress={onPress} />);

    await userEvent.press(drawn.getByRole('button', { name: 'Garden Friends' }));

    expect(onPress).toHaveBeenCalledWith(EPISODE);
  });

  it('draws the programme’s backdrop with its logo rather than its name', async () => {
    const drawn = await render(<RoundCard media={EPISODE} onPress={jest.fn()} />);

    expect(picturesIn(drawn).some((uri) => uri.includes('logo'))).toBe(true);
    expect(drawn.queryByText('Garden Friends')).toBeNull();
  });

  it('writes the name where there is no logo', async () => {
    const drawn = await render(
      <RoundCard media={{ ...EPISODE, hasLogo: false }} onPress={jest.fn()} />,
    );

    expect(drawn.getByText('Garden Friends')).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RoundCard.displayName).toBe('RoundCard');
  });
});
