import { Alert } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, userEvent } from '@testing-library/react-native';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHasLinkedServers } from '@ValenceClient/linking/useHasLinkedServers';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { PlaybackPage } from '@ValenceTv/screens/Account/components/PlaybackPage/PlaybackPage';
import { layOutTheRoom } from '@ValenceTv/testing/layOutTheRoom';

const mockChange = jest.fn((_asked: object) => Promise.resolve(true));

const mockFocused = jest.fn<void, [string | undefined]>();

jest.mock('@ValenceTv/navigation/giveFocusTo', () => ({
  giveFocusTo: (view: { props?: { accessibilityLabel?: string } } | null | undefined) => {
    mockFocused(view?.props?.accessibilityLabel);
  },
}));

jest.mock('@ValenceClient/about/useServerHas', () => ({ useServerHas: jest.fn(() => true) }));

jest.mock('@ValenceClient/linking/useHasLinkedServers', () => ({
  useHasLinkedServers: jest.fn(() => true),
}));

jest.mock('@ValenceClient/profiles/useProfileChange', () => ({
  useProfileChange: () => mockChange,
}));

const STILL_WATCHING = /Ask if you’re still watching, /u;

const aCache = (profile: ViewerProfile | null): QueryClient => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });

  if (profile !== null) {
    cache.setQueryData(profileQueries.watching().queryKey, profile);
  }

  return cache;
};

const drawPage = (
  profile: ViewerProfile | null,
  onTop: () => void = jest.fn(),
  onBelow: () => void = jest.fn(),
) =>
  render(
    <QueryClientProvider client={aCache(profile)}>
      <PlaybackPage onTop={onTop} onBelow={onBelow} />
    </QueryClientProvider>,
  );

beforeEach(() => {
  mockChange.mockClear();
  mockChange.mockImplementation(() => Promise.resolve(true));
  mockFocused.mockClear();
  jest.mocked(useServerHas).mockReturnValue(true);
  jest.mocked(useHasLinkedServers).mockReturnValue(true);
  jest.spyOn(global, 'fetch').mockImplementation(() => new Promise(() => undefined));
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('PlaybackPage', () => {
  it('lists skipping intros, asking if somebody is still watching and preferring the best version', async () => {
    const drawn = await drawPage(aViewerProfile({ skipsIntros: true }));

    expect(drawn.getByText('Playback')).toBeTruthy();
    expect(
      drawn.getByRole('button', {
        name: 'Skip intros automatically, Jump past intros without pressing Skip, On',
      }),
    ).toBeTruthy();
    expect(drawn.getByRole('button', { name: /, 4 episodes$/u })).toBeTruthy();
    expect(
      drawn.getByRole('button', {
        name: 'Prefer the best version, Play a linked server’s better copy when there is one, Off',
      }),
    ).toBeTruthy();
  });

  it('draws nothing until it knows who is watching', async () => {
    const drawn = await drawPage(null);

    expect(drawn.toJSON()).toBeNull();
  });

  it('turns a setting over the moment it is pressed', async () => {
    const drawn = await drawPage(aViewerProfile());

    await userEvent.press(
      drawn.getByRole('button', {
        name: 'Skip intros automatically, Jump past intros without pressing Skip, Off',
      }),
    );
    await userEvent.press(
      drawn.getByRole('button', {
        name: 'Prefer the best version, Play a linked server’s better copy when there is one, Off',
      }),
    );

    expect(mockChange).toHaveBeenCalledWith({ skipsIntros: true });
    expect(mockChange).toHaveBeenCalledWith({ prefersBestCopy: true });
  });

  it('says so where a change could not be saved', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    mockChange.mockImplementation(() => Promise.resolve(false));
    const drawn = await drawPage(aViewerProfile());

    await userEvent.press(
      drawn.getByRole('button', {
        name: 'Skip intros automatically, Jump past intros without pressing Skip, Off',
      }),
    );
    await act(async () => {
      await Promise.resolve();
    });

    expect(alert).toHaveBeenCalledWith('Playback', 'Couldn’t save your changes.');
  });

  it('chooses how often to ask from a list, handing the remote back to its row', async () => {
    const drawn = await drawPage(aViewerProfile());

    await userEvent.press(drawn.getByRole('button', { name: STILL_WATCHING }));
    await layOutTheRoom(drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Never' }));

    expect(mockChange).toHaveBeenCalledWith({ askStillWatchingAfter: 0 });
    expect(mockFocused).toHaveBeenCalledWith(expect.stringMatching(STILL_WATCHING));

    await userEvent.press(drawn.getByRole('button', { name: STILL_WATCHING }));
    await layOutTheRoom(drawn);
    await userEvent.press(drawn.getByRole('button', { name: '2 episodes' }));

    expect(mockChange).toHaveBeenLastCalledWith({ askStillWatchingAfter: 2 });
  });

  it('says never where it never asks', async () => {
    const drawn = await drawPage(aViewerProfile({ askStillWatchingAfter: 0 }));

    expect(drawn.getByRole('button', { name: STILL_WATCHING })).toHaveProp(
      'accessibilityLabel',
      expect.stringMatching(/, Never$/u),
    );
  });

  it('leaves off skipping intros where the server cannot, and preferring the best version with no linked server', async () => {
    jest.mocked(useServerHas).mockReturnValue(false);
    jest.mocked(useHasLinkedServers).mockReturnValue(false);
    const onTop = jest.fn();
    const drawn = await drawPage(aViewerProfile(), onTop);

    expect(drawn.queryByRole('button', { name: /Skip intros automatically/u })).toBeNull();
    expect(drawn.queryByRole('button', { name: /Prefer the best version/u })).toBeNull();

    await fireEvent(drawn.getByRole('button', { name: STILL_WATCHING }), 'focus');

    expect(onTop).toHaveBeenCalledTimes(1);
  });

  it('tells when the remote lands on the first row, and on the rows beneath', async () => {
    const onTop = jest.fn();
    const onBelow = jest.fn();
    const drawn = await drawPage(aViewerProfile(), onTop, onBelow);

    await fireEvent(
      drawn.getByRole('button', {
        name: 'Skip intros automatically, Jump past intros without pressing Skip, Off',
      }),
      'focus',
    );
    await fireEvent(drawn.getByRole('button', { name: STILL_WATCHING }), 'focus');
    await fireEvent(
      drawn.getByRole('button', {
        name: 'Prefer the best version, Play a linked server’s better copy when there is one, Off',
      }),
      'focus',
    );

    expect(onTop).toHaveBeenCalledTimes(1);
    expect(onBelow).toHaveBeenCalledTimes(2);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PlaybackPage.displayName).toBe('PlaybackPage');
  });
});
