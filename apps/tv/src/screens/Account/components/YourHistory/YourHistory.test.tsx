import { fireEvent, render, userEvent } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { viewingQueries } from '@ValenceClient/query/viewingQueries';
import { YourHistory } from '@ValenceTv/screens/Account/components/YourHistory/YourHistory';
import type { Viewing } from '@ValenceContracts/schemas/Viewing';

const aViewing = (
  id: string,
  title: string,
  seriesTitle: string | null,
  isFinished = false,
): Viewing => ({
  id,
  mediaItemId: `media-${id}`,
  title,
  seriesTitle,
  seriesId: seriesTitle === null ? null : `series-${id}`,
  seasonNumber: null,
  episodeNumber: null,
  startedAt: new Date().toISOString(),
  lastWatchedAt: new Date().toISOString(),
  secondsWatched: 600,
  isFinished,
});

const drawWith = (viewings: Viewing[], onOpen = jest.fn(), onFocus = jest.fn()) => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });

  cache.setQueryData(viewingQueries.history().queryKey, { pages: [viewings], pageParams: [0] });

  return render(
    <QueryClientProvider client={cache}>
      <YourHistory onOpen={onOpen} onFocus={onFocus} isReady />
    </QueryClientProvider>,
  );
};

describe('YourHistory', () => {
  it('draws nothing where nothing has been watched', async () => {
    const drawn = await drawWith([]);

    expect(drawn.toJSON()).toBeNull();
  });

  it('shows only the shape of its cards while the remote is passing', async () => {
    const cache = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
    });

    cache.setQueryData(viewingQueries.history().queryKey, {
      pages: [[aViewing('1', 'Arrival', null, true)]],
      pageParams: [0],
    });

    const drawn = await render(
      <QueryClientProvider client={cache}>
        <YourHistory onOpen={jest.fn()} onFocus={jest.fn()} isReady={false} />
      </QueryClientProvider>,
    );

    expect(drawn.queryByText('Arrival')).toBeNull();
    expect(drawn.toJSON()).not.toBeNull();
  });

  it('names a film, and an episode by its programme, opening each, a programme by its series', async () => {
    const onOpen = jest.fn();
    const drawn = await drawWith(
      [aViewing('1', 'Arrival', null, true), aViewing('2', 'Half Loop', 'Severance')],
      onOpen,
    );

    await userEvent.press(drawn.getByText('Arrival'));

    expect(onOpen).toHaveBeenLastCalledWith({ kind: 'film', mediaId: 'media-1', seriesId: null });

    await userEvent.press(drawn.getByText('Severance'));

    expect(onOpen).toHaveBeenLastCalledWith({
      kind: 'show',
      mediaId: 'media-2',
      seriesId: 'series-2',
    });
  });

  it('stands a programme once, at the episode watched last', async () => {
    const drawn = await drawWith([
      {
        ...aViewing('3', 'Hide and Seek', 'Severance'),
        seriesId: 'severance',
        lastWatchedAt: new Date(Date.now() - 60_000).toISOString(),
      },
      {
        ...aViewing('2', 'Half Loop', 'Severance'),
        seriesId: 'severance',
        lastWatchedAt: new Date(Date.now() - 3_600_000).toISOString(),
      },
    ]);

    expect(drawn.getAllByText('Severance')).toHaveLength(1);
    expect(drawn.getByText(/^Hide and Seek · /u)).toBeTruthy();
    expect(drawn.queryByText(/^Half Loop · /u)).toBeNull();
  });

  it('says when the remote comes onto the list', async () => {
    const onFocus = jest.fn();
    const drawn = await drawWith([aViewing('2', 'Half Loop', 'Severance')], jest.fn(), onFocus);

    await fireEvent(drawn.getByLabelText(/^Severance, /u), 'focus');

    expect(onFocus).toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(YourHistory.displayName).toBe('YourHistory');
  });
});
