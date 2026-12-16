import { pickFromAMenu } from '@ValenceMobile/testing/pickFromAMenu';
import { theAMenuItems } from '@ValenceMobile/testing/theAMenuItems';
import { render, userEvent, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fetchShow } from '@ValenceClient/library/fetchShows';
import { fetchWatchProgress } from '@ValenceClient/playback/watchProgress';
import { MediaSummarySchema } from '@ValenceContracts/schemas/Library';
import { ShowDetailSchema } from '@ValenceContracts/schemas/Show';
import { markWatched } from '@ValenceClient/playback/markWatched';
import { chooseFromTheMenu } from '@ValenceMobile/testing/chooseFromTheMenu';
import { theMenuChoices } from '@ValenceMobile/testing/theMenuChoices';
import { holdAWindowOf } from '@ValenceMobile/testing/holdAWindowOf';
import { AShow } from './AShow';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { useLikeThis } from '@ValenceClient/library/useLikeThis';
import type { ReactNode } from 'react';

jest.mock('@ValenceClient/library/fetchShows');
jest.mock('@ValenceClient/library/useLikeThis', () => ({ useLikeThis: jest.fn() }));
jest.mock('@ValenceClient/requests/useRequestableKinds', () => ({
  useRequestableKinds: () => new Set(['series']),
}));
jest.mock('@ValenceClient/session/useWhatIMayDo', () => ({
  useWhatIMayDo: () => ({ may: () => true }),
}));
jest.mock('@ValenceClient/playback/markWatched', () => ({
  markWatched: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('@ValenceClient/playback/watchProgress', () => ({
  ...jest.requireActual<object>('@ValenceClient/playback/watchProgress'),
  fetchWatchProgress: jest.fn(),
}));

const around = (children: ReactNode) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

const anEpisode = (id: string, title: string, seasonNumber: number, episodeNumber: number) =>
  MediaSummarySchema.parse({
    id,
    libraryId: '3fa85f64-5717-4562-b3fc-2c963f66afa7',
    title,
    year: null,
    durationSeconds: 2640,
    width: 1920,
    height: 1080,
    videoCodec: 'hevc',
    videoRange: 'SDR',
    addedAt: '2026-01-01T00:00:00.000Z',
    seasonNumber,
    episodeNumber,
  });

const PILOT = '3fa85f64-5717-4562-b3fc-2c963f66af11';
const LATER = '3fa85f64-5717-4562-b3fc-2c963f66af21';

const aShow = (seasons: { seasonNumber: number; episodes: ReturnType<typeof anEpisode>[] }[]) =>
  ShowDetailSchema.parse({
    id: 'severance',
    libraryId: '3fa85f64-5717-4562-b3fc-2c963f66afa7',
    title: 'Severance',
    seasonCount: seasons.length,
    episodeCount: seasons.reduce((sum, season) => sum + season.episodes.length, 0),
    latestAddedAt: '2026-01-01T00:00:00.000Z',
    coverMediaId: PILOT,
    year: 2022,
    seasons,
  });

const TWO_SEASONS = aShow([
  { seasonNumber: 1, episodes: [anEpisode(PILOT, 'Good News About Hell', 1, 1)] },
  { seasonNumber: 2, episodes: [anEpisode(LATER, 'Hello, Ms. Cobel', 2, 1)] },
]);

const RETURNING = {
  ...TWO_SEASONS,
  status: 'Returning Series',
  nextEpisode: {
    seasonNumber: 3,
    episodeNumber: 1,
    title: 'Hello, Again',
    airDate: new Date().toISOString().slice(0, 10),
  },
};

beforeEach(() => {
  holdAWindowOf(393, 852);
  jest.mocked(useLikeThis).mockReset().mockReturnValue([]);
  jest.mocked(fetchShow).mockReset();
  jest.mocked(fetchWatchProgress).mockReset().mockResolvedValue([]);
});

describe('AShow', () => {
  it('names the programme', async () => {
    jest.mocked(fetchShow).mockResolvedValue(TWO_SEASONS);

    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getAllByText('Severance').length).toBeGreaterThan(0);
    });
  });

  it('offers what is like the programme, by the episode standing for it', async () => {
    jest.mocked(fetchShow).mockResolvedValue(TWO_SEASONS);

    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getAllByText('Severance').length).toBeGreaterThan(0);
    });
    expect(useLikeThis).toHaveBeenCalledWith(PILOT);
  });

  it.each([
    { who: 'an adult’s profile', isKids: false, isOffered: true },
    { who: 'a child’s profile', isKids: true, isOffered: false },
  ])('offers downloading and sharing to $who only where it may', async ({ isKids, isOffered }) => {
    jest
      .mocked(fetchShow)
      .mockResolvedValue({ ...TWO_SEASONS, seriesId: '3fa85f64-5717-4562-b3fc-2c963f66af99' });

    const cache = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
    });

    cache.setQueryData(profileQueries.watching().queryKey, aViewerProfile({ isKids }));

    const drawn = await render(
      <QueryClientProvider client={cache}>
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(drawn.getAllByText('Severance').length).toBeGreaterThan(0);
    });
    expect(drawn.queryByRole('button', { name: 'Download' }) !== null).toBe(isOffered);
    expect(drawn.queryByRole('button', { name: 'Share' }) !== null).toBe(isOffered);
  });

  it('offers its seasons where there is more than one', async () => {
    jest.mocked(fetchShow).mockResolvedValue(TWO_SEASONS);

    await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(theMenuChoices('Season')).toEqual(['Season 1', 'Season 2']);
    });
  });

  it('offers no choice of season for a programme with only one', async () => {
    jest
      .mocked(fetchShow)
      .mockResolvedValue(
        aShow([{ seasonNumber: 1, episodes: [anEpisode(PILOT, 'Good News About Hell', 1, 1)] }]),
      );

    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByText('1. Good News About Hell')).toBeTruthy();
    });

    expect(drawn.queryByText('Season 1')).toBeNull();
  });

  it('opens on the season somebody is up to', async () => {
    jest.mocked(fetchShow).mockResolvedValue(TWO_SEASONS);
    jest.mocked(fetchWatchProgress).mockResolvedValue([
      {
        mediaId: PILOT,
        positionSeconds: 2640,
        durationSeconds: 2640,
        isFinished: true,
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);

    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByText('1. Hello, Ms. Cobel')).toBeTruthy();
    });
  });

  it('shows another season when it is chosen', async () => {
    jest.mocked(fetchShow).mockResolvedValue(TWO_SEASONS);

    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(theMenuChoices('Season')).toContain('Season 2');
    });

    await chooseFromTheMenu('Season', '2');

    expect(drawn.getByText('1. Hello, Ms. Cobel')).toBeTruthy();
  });

  it('plays an episode from where they left it', async () => {
    jest.mocked(fetchShow).mockResolvedValue(TWO_SEASONS);
    jest.mocked(fetchWatchProgress).mockResolvedValue([
      {
        mediaId: PILOT,
        positionSeconds: 900,
        durationSeconds: 2640,
        isFinished: false,
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);

    const onWatch = jest.fn();
    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={onWatch}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByLabelText(/^(Play|Resume) Good News About Hell/)).toBeTruthy();
    });

    await userEvent.press(drawn.getByLabelText(/^(Play|Resume) Good News About Hell/));

    expect(onWatch).toHaveBeenCalledWith(PILOT, 900);
  });

  it('plays an episode nobody started from the beginning', async () => {
    jest.mocked(fetchShow).mockResolvedValue(TWO_SEASONS);

    const onWatch = jest.fn();
    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={onWatch}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByLabelText(/^(Play|Resume) Good News About Hell/)).toBeTruthy();
    });

    await userEvent.press(drawn.getByLabelText(/^(Play|Resume) Good News About Hell/));

    expect(onWatch).toHaveBeenCalledWith(PILOT, 0);
  });

  it('starts an episode picked at random from the shuffle joined to the play button', async () => {
    jest.mocked(fetchShow).mockResolvedValue(TWO_SEASONS);

    const onShuffle = jest.fn();
    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onShuffle={onShuffle}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByLabelText('Shuffle episodes')).toBeTruthy();
    });

    await userEvent.press(drawn.getByLabelText('Shuffle episodes'));

    expect(onShuffle).toHaveBeenCalledWith(
      expect.stringMatching(new RegExp(`^(${PILOT}|${LATER})$`)),
    );
  });

  it('offers no shuffle for a programme of one episode', async () => {
    jest
      .mocked(fetchShow)
      .mockResolvedValue(
        aShow([{ seasonNumber: 1, episodes: [anEpisode(PILOT, 'Good News About Hell', 1, 1)] }]),
      );

    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onShuffle={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByLabelText('Play S1 E1')).toBeTruthy();
    });

    expect(drawn.queryByLabelText('Shuffle episodes')).toBeNull();
  });

  it('offers no shuffle for a programme of specials alone, since a shuffle skips them', async () => {
    jest.mocked(fetchShow).mockResolvedValue(
      aShow([
        {
          seasonNumber: 0,
          episodes: [
            anEpisode(PILOT, 'Behind the Scenes', 0, 1),
            anEpisode(LATER, 'Bloopers', 0, 2),
          ],
        },
      ]),
    );

    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onShuffle={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getAllByLabelText(/^Play/).length).toBeGreaterThan(0);
    });

    expect(drawn.queryByLabelText('Shuffle episodes')).toBeNull();
  });

  it('says so where the programme could not be read', async () => {
    jest.mocked(fetchShow).mockResolvedValue(null);

    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByText('Couldn’t load that series.')).toBeTruthy();
    });
  });

  it('marks an episode watched, and the season shown all at once', async () => {
    jest.mocked(fetchShow).mockResolvedValue(TWO_SEASONS);

    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    await userEvent.press(await drawn.findByLabelText('Mark Good News About Hell as watched'));

    expect(markWatched).toHaveBeenCalledWith(
      [expect.objectContaining({ title: 'Good News About Hell' })],
      true,
    );

    await userEvent.press(drawn.getByLabelText('Mark season watched'));

    expect(markWatched).toHaveBeenLastCalledWith(
      [expect.objectContaining({ title: 'Good News About Hell' })],
      true,
    );
  });

  it('offers to take the season back once every episode in it is watched', async () => {
    jest.mocked(fetchShow).mockResolvedValue(TWO_SEASONS);
    jest.mocked(fetchWatchProgress).mockResolvedValue(
      TWO_SEASONS.seasons
        .flatMap((season) => season.episodes)
        .map((one) => ({
          mediaId: one.id,
          positionSeconds: 60,
          durationSeconds: 60,
          isFinished: true,
          updatedAt: '2026-01-01T00:00:00.000Z',
        })),
    );

    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    expect(await drawn.findByLabelText('Mark season unwatched')).toBeTruthy();
    expect(drawn.getByLabelText('Mark Good News About Hell as unwatched')).toBeTruthy();
  });

  it('offers to request more from its menu where an aired season is missing', async () => {
    jest.mocked(fetchShow).mockResolvedValue({
      ...TWO_SEASONS,
      tmdbId: 95396,
      shape: [
        { seasonNumber: 1, episodeCount: 1, episodes: [] },
        { seasonNumber: 2, episodeCount: 1, episodes: [] },
        { seasonNumber: 3, episodeCount: 10, episodes: [] },
      ],
    });

    const onRequestMore = jest.fn();
    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onRequestMore={onRequestMore}
        />,
      ),
    );

    await drawn.findByLabelText('More');
    await pickFromAMenu('Request more…');

    expect(onRequestMore).toHaveBeenCalledWith(95396);
  });

  it('offers nothing more where every aired episode is held', async () => {
    jest.mocked(fetchShow).mockResolvedValue({
      ...TWO_SEASONS,
      tmdbId: 95396,
      shape: [
        { seasonNumber: 1, episodeCount: 1, episodes: [] },
        { seasonNumber: 2, episodeCount: 1, episodes: [] },
      ],
    });

    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
          onRequestMore={jest.fn()}
        />,
      ),
    );

    await drawn.findByLabelText('More');

    expect(theAMenuItems()).not.toContain('Request more…');
  });

  it('says where the programme stands and its next episode apart, on a phone', async () => {
    jest.mocked(fetchShow).mockResolvedValue(RETURNING);

    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    expect(await drawn.findByText('Returning')).toBeTruthy();
    expect(drawn.getByText('Next: S3 E1 · Airs today')).toBeTruthy();
    expect(drawn.queryByText('Returning · S3 E1 · Airs today')).toBeNull();
  });

  it('folds the next episode into where the programme stands, opened out', async () => {
    holdAWindowOf(669, 871);
    jest.mocked(fetchShow).mockResolvedValue(RETURNING);

    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    expect(await drawn.findByText('Returning · S3 E1 · Airs today')).toBeTruthy();
    expect(drawn.getByText('2022 · 2 seasons')).toBeTruthy();
    expect(drawn.queryByText('Next: S3 E1 · Airs today')).toBeNull();
  });

  it('still says what is next, opened out, where it cannot say where the programme stands', async () => {
    holdAWindowOf(669, 871);
    jest.mocked(fetchShow).mockResolvedValue({ ...RETURNING, status: null });

    const drawn = await render(
      around(
        <AShow
          libraryId="l"
          showId="s"
          onWatch={jest.fn()}
          onLookAt={jest.fn()}
          onLookAtShow={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    expect(await drawn.findByText('Next: S3 E1 · Airs today')).toBeTruthy();
  });
});
