import { z } from 'zod';
import { render, userEvent } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { theDrawnRoot } from '@ValenceMobile/testing/theDrawnRoot';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { MediaSummarySchema } from '@ValenceContracts/schemas/Library';
import { ComingUpSchema } from '@ValenceContracts/schemas/Show';
import { AHomeShelf } from './AHomeShelf';

const LIBRARY = '3fa85f64-5717-4562-b3fc-2c963f66afa7';

const aFilm = MediaSummarySchema.parse({
  id: '3fa85f64-5717-4562-b3fc-2c963f66afa1',
  libraryId: LIBRARY,
  title: 'Arrival',
  year: 2016,
  durationSeconds: 6960,
  width: 1920,
  height: 1080,
  videoCodec: 'hevc',
  videoRange: 'SDR',
  addedAt: '2026-01-01T00:00:00.000Z',
});

const anEpisode = MediaSummarySchema.parse({
  id: '3fa85f64-5717-4562-b3fc-2c963f66afa3',
  libraryId: LIBRARY,
  title: 'Good News About Hell',
  year: 2022,
  durationSeconds: 3300,
  width: 1920,
  height: 1080,
  videoCodec: 'hevc',
  videoRange: 'SDR',
  addedAt: '2026-01-01T00:00:00.000Z',
  seriesId: 'severance',
  seriesTitle: 'Severance',
  seasonNumber: 1,
  episodeNumber: 1,
});

const { shows: upcoming } = ComingUpSchema.parse({
  shows: [
    {
      show: {
        id: 'severance',
        libraryId: LIBRARY,
        title: 'Severance',
        seasonCount: 2,
        episodeCount: 19,
        latestAddedAt: '2026-01-01T00:00:00.000Z',
        coverMediaId: '3fa85f64-5717-4562-b3fc-2c963f66afa2',
      },
      episode: { seasonNumber: 3, episodeNumber: 1, title: 'Hello', airDate: '2026-10-01' },
    },
  ],
});

beforeEach(() => {
  installPlatform(aFakePlatform());
});

const WidthSchema = z.object({ width: z.number() });

/**
 * How many things drawn are as wide as asked.
 *
 * @param width - How wide.
 * @returns How many are.
 */
const drawnAsWideAs = (width: number): number =>
  theDrawnRoot().queryAll(
    (node) => WidthSchema.safeParse(StyleSheet.flatten(node.props.style)).data?.width === width,
  ).length;

/**
 * Draws a row of one film, at the size asked.
 *
 * @param drawsPosters - Whether to stand it on its poster.
 * @returns What was drawn.
 */
const aRowOfOne = (drawsPosters: boolean) =>
  render(
    <AHomeShelf
      shelf={{ kind: 'rail', rail: { id: 'recent', title: 'Recently added', items: [aFilm] } }}
      upcoming={upcoming}
      progress={new Map()}
      today="2026-09-24"
      onLookAt={jest.fn()}
      onLookAtShow={jest.fn()}
      flagOf={() => null}
      drawsPosters={drawsPosters}
    />,
    { wrapper: CacheScope },
  );

describe('AHomeShelf', () => {
  it('draws a row of titles under its name, each opening its page', async () => {
    const onLookAt = jest.fn();
    const drawn = await render(
      <AHomeShelf
        shelf={{ kind: 'rail', rail: { id: 'recent', title: 'Recently added', items: [aFilm] } }}
        upcoming={upcoming}
        progress={new Map()}
        today="2026-09-24"
        onLookAt={onLookAt}
        onLookAtShow={jest.fn()}
        flagOf={() => null}
      />,
      { wrapper: CacheScope },
    );

    expect(drawn.getByText('Recently added')).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Arrival' }));

    expect(onLookAt).toHaveBeenCalledWith(aFilm.id);
  });

  it('draws what somebody is part way through as one picture for its programme, opening the programme', async () => {
    const onLookAt = jest.fn();
    const onLookAtShow = jest.fn();
    const drawn = await render(
      <AHomeShelf
        shelf={{
          kind: 'rail',
          rail: { id: 'resume', title: 'Continue watching', items: [anEpisode] },
        }}
        upcoming={upcoming}
        progress={new Map()}
        today="2026-09-24"
        onLookAt={onLookAt}
        onLookAtShow={onLookAtShow}
        flagOf={() => null}
      />,
      { wrapper: CacheScope },
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Severance' }));

    expect(onLookAtShow).toHaveBeenCalledWith(LIBRARY, 'severance');
    expect(onLookAt).not.toHaveBeenCalled();
  });

  it('offers to take a title off what somebody is part way through when it is held', async () => {
    const onDismiss = jest.fn();
    const drawn = await render(
      <AHomeShelf
        shelf={{
          kind: 'rail',
          rail: { id: 'resume', title: 'Continue watching', items: [anEpisode] },
        }}
        upcoming={upcoming}
        progress={new Map()}
        today="2026-09-24"
        onLookAt={jest.fn()}
        onLookAtShow={jest.fn()}
        flagOf={() => null}
        onDismiss={onDismiss}
      />,
      { wrapper: CacheScope },
    );

    await userEvent.longPress(drawn.getByRole('button', { name: 'Severance' }));

    expect(onDismiss).toHaveBeenCalledWith(anEpisode);
  });

  it('offers nothing when a title on any other row is held', async () => {
    const onDismiss = jest.fn();
    const onLookAt = jest.fn();
    const drawn = await render(
      <AHomeShelf
        shelf={{ kind: 'rail', rail: { id: 'recent', title: 'Recently added', items: [aFilm] } }}
        upcoming={upcoming}
        progress={new Map()}
        today="2026-09-24"
        onLookAt={onLookAt}
        onLookAtShow={jest.fn()}
        flagOf={() => null}
        onDismiss={onDismiss}
      />,
      { wrapper: CacheScope },
    );

    await userEvent.longPress(drawn.getByRole('button', { name: 'Arrival' }));

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('tells which genre a row is drawn from when its name is held down', async () => {
    const onHoldGenre = jest.fn();
    const drawn = await render(
      <AHomeShelf
        shelf={{
          kind: 'rail',
          rail: { id: 'genre:Westerns', title: 'Westerns', genre: 'Westerns', items: [aFilm] },
        }}
        upcoming={upcoming}
        progress={new Map()}
        today="2026-09-24"
        onLookAt={jest.fn()}
        onLookAtShow={jest.fn()}
        flagOf={() => null}
        onHoldGenre={onHoldGenre}
      />,
      { wrapper: CacheScope },
    );

    await userEvent.longPress(drawn.getByRole('button', { name: 'Westerns' }));

    expect(onHoldGenre).toHaveBeenCalledWith('Westerns');
  });

  it('offers nothing when the name of a row drawn from no genre is held down', async () => {
    const drawn = await render(
      <AHomeShelf
        shelf={{ kind: 'rail', rail: { id: 'recent', title: 'Recently added', items: [aFilm] } }}
        upcoming={upcoming}
        progress={new Map()}
        today="2026-09-24"
        onLookAt={jest.fn()}
        onLookAtShow={jest.fn()}
        flagOf={() => null}
        onHoldGenre={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    expect(drawn.queryByRole('button', { name: 'Recently added' })).toBeNull();
  });

  it('flags what is new about a title across its picture', async () => {
    const drawn = await render(
      <AHomeShelf
        shelf={{ kind: 'rail', rail: { id: 'recent', title: 'Recently added', items: [aFilm] } }}
        upcoming={upcoming}
        progress={new Map()}
        today="2026-09-24"
        onLookAt={jest.fn()}
        onLookAtShow={jest.fn()}
        flagOf={(media) => (media.id === aFilm.id ? 'New episode' : null)}
      />,
      { wrapper: CacheScope },
    );

    expect(drawn.getByText('New episode')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Arrival, New episode' })).toBeTruthy();
  });

  it('draws what is coming up, each opening its programme', async () => {
    const onLookAtShow = jest.fn();
    const drawn = await render(
      <AHomeShelf
        shelf={{ kind: 'comingUp' }}
        upcoming={upcoming}
        progress={new Map()}
        today="2026-09-24"
        onLookAt={jest.fn()}
        onLookAtShow={onLookAtShow}
        flagOf={() => null}
      />,
      { wrapper: CacheScope },
    );

    expect(drawn.getByText('Coming up')).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Severance' }));

    expect(onLookAtShow).toHaveBeenCalledWith(LIBRARY, 'severance');
  });

  it('stands its titles on their posters where asked to, as a kids’ front page has them', async () => {
    await aRowOfOne(true);

    expect(drawnAsWideAs(104)).toBeGreaterThan(0);
    expect(drawnAsWideAs(208)).toBe(0);
  });

  it('draws its titles as wide pictures otherwise', async () => {
    await aRowOfOne(false);

    expect(drawnAsWideAs(208)).toBeGreaterThan(0);
    expect(drawnAsWideAs(104)).toBe(0);
  });

  it('draws a round row as large round pictures, each opening its programme', async () => {
    const onLookAtShow = jest.fn();
    const drawn = await render(
      <AHomeShelf
        shelf={{
          kind: 'rail',
          rail: { id: 'your-shows', title: 'Your shows', items: [anEpisode], isRound: true },
        }}
        upcoming={upcoming}
        progress={new Map()}
        today="2026-09-24"
        onLookAt={jest.fn()}
        onLookAtShow={onLookAtShow}
        flagOf={() => null}
        drawsPosters
      />,
      { wrapper: CacheScope },
    );

    expect(drawnAsWideAs(132)).toBeGreaterThan(0);

    await userEvent.press(drawn.getByRole('button', { name: 'Severance' }));

    expect(onLookAtShow).toHaveBeenCalledWith(LIBRARY, 'severance');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AHomeShelf.displayName).toBe('AHomeShelf');
  });
});
