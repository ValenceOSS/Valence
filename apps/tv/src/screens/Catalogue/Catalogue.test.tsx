import { fireEvent, render, userEvent, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { viewingQueries } from '@ValenceClient/query/viewingQueries';
import { collectionQueries } from '@ValenceClient/query/collectionQueries';
import { CollectionSchema } from '@ValenceContracts/schemas/Collection';
import { forgetPlatform, installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import {
  readBrowseArrangement,
  saveBrowseArrangement,
} from '@ValenceClient/library/browseArrangementPreference';
import type { WatchProgress } from '@ValenceContracts/schemas/WatchProgress';
import { Catalogue } from '@ValenceTv/screens/Catalogue/Catalogue';
import { layOutTheRoom } from '@ValenceTv/testing/layOutTheRoom';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';

const LIBRARY = '00000000-0000-4000-8000-0000000000aa';

const aMedia = (overrides: Partial<MediaSummary> = {}): MediaSummary => ({
  id: '00000000-0000-4000-8000-000000000001',
  libraryId: LIBRARY,
  title: 'Arrival',
  year: 2016,
  durationSeconds: 6960,
  width: 1920,
  height: 1080,
  videoCodec: 'h264',
  videoRange: 'SDR',
  addedAt: '2026-09-19T00:00:00.000Z',
  hasPoster: true,
  hasBackdrop: true,
  hasLogo: false,
  seriesId: null,
  ...overrides,
});

const aCacheHolding = (
  kind: 'films' | 'shows',
  items: MediaSummary[] | null,
  progress: WatchProgress[],
): QueryClient => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });

  if (items !== null) {
    cache.setQueryData(libraryQueries.everything([LIBRARY], { kind }).queryKey, items);
  }

  cache.setQueryData(viewingQueries.progress().queryKey, progress);

  return cache;
};

const LAID_OUT = { nativeEvent: { layout: { x: 0, y: 0, width: 1920, height: 1080 } } };

const drawCatalogue = async (
  kind: 'films' | 'shows',
  items: MediaSummary[] | null,
  told: {
    onOpen?: (media: MediaSummary) => void;
    onFeature?: (media: MediaSummary) => void;
    prepare?: (cache: QueryClient) => void;
  } = {},
  progress: WatchProgress[] = [],
) => {
  const cache = aCacheHolding(kind, items, progress);

  told.prepare?.(cache);

  const drawn = await render(
    <QueryClientProvider client={cache}>
      <Catalogue
        kind={kind}
        watchable={[LIBRARY]}
        onOpen={told.onOpen ?? jest.fn()}
        onFeature={told.onFeature ?? jest.fn()}
        upTo={null}
      />
    </QueryClientProvider>,
  );

  if (drawn.root !== null) {
    await fireEvent(drawn.root, 'layout', LAID_OUT);
  }

  return drawn;
};

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.spyOn(global, 'fetch').mockImplementation(() => new Promise(() => undefined));
});

afterEach(() => {
  jest.restoreAllMocks();
  forgetPlatform();
});

const posters = (drawn: Awaited<ReturnType<typeof drawCatalogue>>, names: readonly string[]) => {
  const every = drawn.getAllByRole('button');
  const at = (name: string) =>
    every.indexOf(drawn.getByRole('button', { name: new RegExp(`^${name}`) }));

  return names
    .filter((name) => drawn.queryByRole('button', { name: new RegExp(`^${name}`) }) !== null)
    .sort((left, right) => at(left) - at(right));
};

const FIRST_IN = aMedia({
  id: '00000000-0000-4000-8000-000000000011',
  title: 'First In',
  addedAt: '2026-03-01T00:00:00.000Z',
});

const LAST_IN = aMedia({
  id: '00000000-0000-4000-8000-000000000012',
  title: 'Last In',
  addedAt: '2026-05-01T00:00:00.000Z',
});

const LONG_RUNNING = [
  aMedia({
    id: '00000000-0000-4000-8000-000000000021',
    title: 'Pilot',
    seriesId: 'long',
    seriesTitle: 'Long Running',
    seasonNumber: 1,
    episodeNumber: 1,
    addedAt: '2025-01-01T00:00:00.000Z',
  }),
  aMedia({
    id: '00000000-0000-4000-8000-000000000022',
    title: 'Return',
    seriesId: 'long',
    seriesTitle: 'Long Running',
    seasonNumber: 2,
    episodeNumber: 1,
    addedAt: '2026-06-01T00:00:00.000Z',
  }),
];

const ALREADY_OVER = aMedia({
  id: '00000000-0000-4000-8000-000000000023',
  title: 'Beginnings',
  seriesId: 'over',
  seriesTitle: 'Already Over',
  seasonNumber: 1,
  episodeNumber: 1,
  addedAt: '2026-03-01T00:00:00.000Z',
});

const FINISHED = (mediaId: string): WatchProgress => ({
  mediaId,
  positionSeconds: 6960,
  durationSeconds: 6960,
  isFinished: true,
  updatedAt: '2026-09-19T00:00:00.000Z',
});

describe('Catalogue', () => {
  it('says there are no films when the library has none', async () => {
    const drawn = await drawCatalogue('films', []);

    expect(drawn.getByText('No films yet')).toBeTruthy();
  });

  it('says there are no shows when the library has none', async () => {
    const drawn = await drawCatalogue('shows', []);

    expect(drawn.getByText('No shows yet')).toBeTruthy();
  });

  it('draws nothing to choose while the library is still being read', async () => {
    const drawn = await drawCatalogue('films', null);

    expect(drawn.queryByText('Films')).toBeNull();
    expect(drawn.queryByRole('button')).toBeNull();
  });

  it('shows every film as a poster and lights the page with the first', async () => {
    const arrival = aMedia();
    const onFeature = jest.fn();
    const drawn = await drawCatalogue(
      'films',
      [arrival, aMedia({ id: '00000000-0000-4000-8000-000000000002', title: 'Dune' })],
      { onFeature },
    );

    expect(drawn.getByText('Films')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Arrival' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Dune' })).toBeTruthy();
    expect(onFeature).toHaveBeenCalledWith(arrival);
  });

  it('shows a programme once however many episodes it has', async () => {
    const drawn = await drawCatalogue('shows', [
      aMedia({
        id: '00000000-0000-4000-8000-000000000003',
        title: 'Pilot',
        seriesId: 'severance',
        seriesTitle: 'Severance',
        seasonNumber: 1,
        episodeNumber: 1,
      }),
      aMedia({
        id: '00000000-0000-4000-8000-000000000004',
        title: 'Half Loop',
        seriesId: 'severance',
        seriesTitle: 'Severance',
        seasonNumber: 1,
        episodeNumber: 2,
      }),
    ]);

    expect(drawn.getByText('Shows')).toBeTruthy();
    expect(drawn.getAllByRole('button', { name: 'Severance' })).toHaveLength(1);
  });

  it('opens the title chosen', async () => {
    const arrival = aMedia();
    const onOpen = jest.fn();
    const drawn = await drawCatalogue('films', [arrival], { onOpen });

    await userEvent.press(drawn.getByRole('button', { name: 'Arrival' }));

    expect(onOpen).toHaveBeenCalledWith(arrival);
  });

  it('lights the page with the poster the remote rests on', async () => {
    const dune = aMedia({ id: '00000000-0000-4000-8000-000000000002', title: 'Dune' });
    const onFeature = jest.fn();
    const drawn = await drawCatalogue('films', [aMedia(), dune], { onFeature });

    await fireEvent(drawn.getByRole('button', { name: 'Dune' }), 'focus');

    await waitFor(() => {
      expect(onFeature).toHaveBeenLastCalledWith(dune);
    });
  });

  it('puts what arrived most recently first until another order is chosen', async () => {
    const drawn = await drawCatalogue('films', [FIRST_IN, LAST_IN]);

    expect(posters(drawn, ['First In', 'Last In'])).toEqual(['Last In', 'First In']);
  });

  it('orders the page as chosen, and remembers it for that page on this television', async () => {
    const drawn = await drawCatalogue('films', [FIRST_IN, LAST_IN]);

    await userEvent.press(drawn.getByRole('button', { name: 'Title' }));

    expect(posters(drawn, ['First In', 'Last In'])).toEqual(['First In', 'Last In']);
    expect(readBrowseArrangement('films')).toEqual({ order: 'title', isHidingWatched: false });
    expect(readBrowseArrangement('shows')).toEqual({ order: 'added', isHidingWatched: false });
  });

  it('opens in the order this page was left in', async () => {
    saveBrowseArrangement('films', { order: 'title', isHidingWatched: false });

    const drawn = await drawCatalogue('films', [FIRST_IN, LAST_IN]);

    expect(posters(drawn, ['First In', 'Last In'])).toEqual(['First In', 'Last In']);
  });

  it('puts a programme first when a new episode of it arrives', async () => {
    const drawn = await drawCatalogue('shows', [...LONG_RUNNING, ALREADY_OVER]);

    expect(posters(drawn, ['Already Over', 'Long Running'])).toEqual([
      'Long Running',
      'Already Over',
    ]);
  });

  it('leaves out what has been watched while asked to, and says so when that is everything', async () => {
    const drawn = await drawCatalogue('films', [FIRST_IN, LAST_IN], {}, [FINISHED(LAST_IN.id)]);

    await userEvent.press(drawn.getByRole('button', { name: 'Unwatched only' }));

    expect(posters(drawn, ['First In', 'Last In'])).toEqual(['First In']);
    expect(readBrowseArrangement('films').isHidingWatched).toBe(true);

    await userEvent.press(drawn.getByRole('button', { name: 'Unwatched only' }));

    expect(posters(drawn, ['First In', 'Last In'])).toEqual(['Last In', 'First In']);
  });

  it('says everything has been watched rather than that there is nothing here', async () => {
    saveBrowseArrangement('films', { order: 'added', isHidingWatched: true });

    const drawn = await drawCatalogue('films', [FIRST_IN], {}, [FINISHED(FIRST_IN.id)]);

    expect(drawn.getByText('You’ve watched everything here.')).toBeTruthy();
    expect(drawn.queryByText('No films yet')).toBeNull();
    expect(drawn.getByRole('button', { name: 'Unwatched only' })).toBeTruthy();
  });

  it('narrows the wall by a genre chosen from the panel, and says where nothing is left', async () => {
    const drawn = await drawCatalogue('films', [FIRST_IN, LAST_IN], {
      prepare: (cache) => {
        cache.setQueryData(libraryQueries.facets().queryKey, {
          genres: ['Drama', 'Comedy'],
          decades: [],
          maxRating: 0,
          audioLanguages: [],
          audioCodecs: [],
          audioChannels: [],
          occasions: [],
        });
        cache.setQueryData(
          libraryQueries.everything([LIBRARY], { kind: 'films', genres: ['Drama'] }).queryKey,
          [LAST_IN],
        );
        cache.setQueryData(
          libraryQueries.everything([LIBRARY], { kind: 'films', genres: ['Comedy'] }).queryKey,
          [],
        );
      },
    });

    await userEvent.press(drawn.getByRole('button', { name: 'Filters' }));
    await layOutTheRoom(drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Genre, Any' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Drama' }));

    expect(posters(drawn, ['First In', 'Last In'])).toEqual(['Last In']);

    await userEvent.press(drawn.getByRole('button', { name: 'Genre, Drama' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Comedy' }));

    expect(drawn.getByText('Nothing matches those')).toBeTruthy();
  });

  it('shelves the collections of films above the films, and none of shows', async () => {
    const aCollection = (id: string, name: string, holds: ('film' | 'series')[]) =>
      CollectionSchema.parse({
        id,
        name,
        description: null,
        isOrdered: true,
        hasOwnArtwork: false,
        entryCount: 1,
        coverMediaIds: [],
        holds,
        updatedAt: '2026-10-02T00:00:00.000Z',
      });
    const films = aCollection('00000000-0000-4000-8000-00000000c011', 'Film saga', ['film']);
    const shows = aCollection('00000000-0000-4000-8000-00000000c012', 'Show saga', ['series']);
    const dune = aMedia({ id: '00000000-0000-4000-8000-000000000002', title: 'Dune' });

    const drawn = await drawCatalogue('films', [aMedia()], {
      prepare: (cache) => {
        cache.setQueryData(collectionQueries.all().queryKey, [films, shows]);

        for (const collection of [films, shows]) {
          cache.setQueryData(collectionQueries.one(collection.id).queryKey, {
            collection,
            entries: [
              {
                id: '00000000-0000-4000-8000-00000000e001',
                position: 1,
                addedAt: '2026-10-02T00:00:00.000Z',
                kind: 'film',
                media: dune,
              },
            ],
          });
        }
      },
    });

    expect(await drawn.findByText('Film saga')).toBeTruthy();
    expect(drawn.queryByText('Show saga')).toBeNull();
  });
});
