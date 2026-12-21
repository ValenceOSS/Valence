import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, userEvent } from '@testing-library/react-native';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { aMediaRequest } from '@ValenceClient/testing/aMediaRequest';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import { RequestsPage } from '@ValenceTv/screens/Account/components/RequestsPage/RequestsPage';
import { ShowsThePane } from '@ValenceTv/screens/Account/ShowsThePane';

jest.mock('@ValenceClient/session/auth', () => ({
  fetchSession: () => new Promise(() => undefined),
}));

const DUNE = aMediaRequest({
  id: '00000000-0000-4000-8000-00000000000a',
  title: 'Dune',
  state: 'available',
  createdAt: '2026-09-01T00:00:00.000Z',
});

const ARRIVAL = aMediaRequest({
  id: '00000000-0000-4000-8000-00000000000b',
  title: 'Arrival',
  state: 'wanted',
  createdAt: '2026-09-02T00:00:00.000Z',
});

const SICARIO = aMediaRequest({
  id: '00000000-0000-4000-8000-00000000000c',
  title: 'Sicario',
  state: 'available',
  createdAt: '2026-09-03T00:00:00.000Z',
});

const anAlbum = aMediaRequest({
  id: '00000000-0000-4000-8000-00000000000d',
  kind: 'album',
  title: 'Blue',
  state: 'available',
});

const kept = aMediaRequest({
  id: '00000000-0000-4000-8000-00000000000e',
  title: 'Prisoners',
  state: 'available',
  origin: 'monitored',
});

const aCache = (requests: MediaRequest[] | null): QueryClient => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });

  if (requests !== null) {
    cache.setQueryData(requestsQueries.mediaRequests().queryKey, requests);
  }

  return cache;
};

type Told = {
  onOpen?: (request: MediaRequest) => void;
  onTop?: () => void;
  onBelow?: () => void;
  isReady?: boolean;
  isShown?: boolean;
};

const drawPage = (cache: QueryClient, told: Told = {}) =>
  render(
    <QueryClientProvider client={cache}>
      <ShowsThePane value={told.isShown ?? true}>
        <RequestsPage
          onOpen={told.onOpen ?? jest.fn()}
          onTop={told.onTop ?? jest.fn()}
          onBelow={told.onBelow ?? jest.fn()}
          isReady={told.isReady ?? true}
        />
      </ShowsThePane>
    </QueryClientProvider>,
  );

beforeEach(() => {
  jest.spyOn(global, 'fetch').mockImplementation(() => new Promise(() => undefined));
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('RequestsPage', () => {
  it('shelves the films and series asked for by what each needs next, newest first', async () => {
    const drawn = await drawPage(aCache([DUNE, ARRIVAL, SICARIO]));

    expect(drawn.getByText('Requests')).toBeTruthy();
    expect(drawn.getAllByText('Missing').length).toBeGreaterThan(0);
    expect(drawn.getAllByText('In the library').length).toBeGreaterThan(0);

    const buttons = drawn.getAllByRole('button');

    expect(buttons.indexOf(drawn.getByRole('button', { name: /Sicario/u }))).toBeLessThan(
      buttons.indexOf(drawn.getByRole('button', { name: /Dune/u })),
    );
  });

  it('leaves off music, books and what is only kept watch on', async () => {
    const drawn = await drawPage(aCache([DUNE, anAlbum, kept]));

    expect(drawn.queryByRole('button', { name: /Blue/u })).toBeNull();
    expect(drawn.queryByRole('button', { name: /Prisoners/u })).toBeNull();
    expect(drawn.getByRole('button', { name: /Dune/u })).toBeTruthy();
  });

  it('opens the request chosen', async () => {
    const onOpen = jest.fn();
    const drawn = await drawPage(aCache([DUNE]), { onOpen });

    await userEvent.press(drawn.getByRole('button', { name: /Dune/u }));

    expect(onOpen).toHaveBeenCalledWith(DUNE);
  });

  it('tells when the remote lands on the first shelf, and on a shelf beneath it', async () => {
    const onTop = jest.fn();
    const onBelow = jest.fn();
    const drawn = await drawPage(aCache([DUNE, ARRIVAL]), { onTop, onBelow });

    await fireEvent(drawn.getByRole('button', { name: /Arrival/u }), 'focus');

    expect(onTop).toHaveBeenCalledTimes(1);
    expect(onBelow).not.toHaveBeenCalled();

    await fireEvent(drawn.getByRole('button', { name: /Dune/u }), 'focus');

    expect(onBelow).toHaveBeenCalledTimes(1);
  });

  it('says so while nothing has been asked for', async () => {
    const drawn = await drawPage(aCache([kept]));

    expect(drawn.getByText('No requests yet.')).toBeTruthy();
    expect(drawn.getByText('Find a title in Search and request it from its page.')).toBeTruthy();
  });

  it('shows only the shape of its shelves while the remote is passing', async () => {
    const drawn = await drawPage(aCache([DUNE]), { isReady: false });

    expect(drawn.getByText('Requests')).toBeTruthy();
    expect(drawn.queryByRole('button', { name: /Dune/u })).toBeNull();
    expect(drawn.queryByText('No requests yet.')).toBeNull();
  });

  it('says the requests could not be read where reading them failed', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('offline'));
    const drawn = await drawPage(aCache(null));

    expect(await drawn.findByText('Couldn’t load these.')).toBeTruthy();
    expect(drawn.queryByText('No requests yet.')).toBeNull();
  });

  it('reads nothing while its page is out of sight', async () => {
    const asked = jest.spyOn(global, 'fetch');
    const drawn = await drawPage(aCache(null), { isShown: false });

    expect(drawn.getByText('Requests')).toBeTruthy();
    expect(asked).not.toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RequestsPage.displayName).toBe('RequestsPage');
  });
});
