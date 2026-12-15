import { act, render, userEvent, waitFor } from '@testing-library/react-native';
import { Alert, BackHandler, TVEventControl } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHasLinkedServers } from '@ValenceClient/linking/useHasLinkedServers';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { WhileWatchingPanel } from '@ValenceTv/screens/Account/components/WhileWatchingPanel/WhileWatchingPanel';
import type { ProfileChange } from '@ValenceClient/profiles/ProfileChange';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

jest.mock('@ValenceClient/about/useServerHas');
jest.mock('@ValenceClient/linking/useHasLinkedServers');

jest.mock('@ValenceClient/profiles/useProfileChange', () => ({ useProfileChange: jest.fn() }));

const mockChange = jest.fn<Promise<boolean>, [ProfileChange]>();

const pressed: { back: Parameters<typeof BackHandler.addEventListener>[1] | null } = {
  back: null,
};

/**
 * Presses the remote's Menu button.
 */
const pressMenu = async () => {
  await act(async () => {
    pressed.back?.({ type: 'hardwareBackPress', timeStamp: 0 });
    await Promise.resolve();
  });
};

/**
 * Draws the panel for a profile, in a cache that already holds it as the one watching.
 *
 * @param profile - The profile watching.
 * @param onClose - What closing tells.
 * @returns What was drawn.
 */
const drawFor = (profile: ViewerProfile, onClose: () => void = jest.fn()) => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });

  cache.setQueryData(profileQueries.watching().queryKey, profile);

  return render(
    <QueryClientProvider client={cache}>
      <WhileWatchingPanel onClose={onClose} />
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  jest.mocked(useServerHas).mockReturnValue(true);
  jest.mocked(useHasLinkedServers).mockReturnValue(true);
  mockChange.mockReset().mockResolvedValue(true);
  jest.mocked(useProfileChange).mockReturnValue(mockChange);
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  pressed.back = null;
  jest.spyOn(TVEventControl, 'enableTVMenuKey').mockImplementation(() => undefined);
  jest.spyOn(TVEventControl, 'disableTVMenuKey').mockImplementation(() => undefined);
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_type, handler) => {
    pressed.back = handler;

    return { remove: () => undefined };
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('WhileWatchingPanel', () => {
  it('says what each choice is set to now, starting the remote at the top', async () => {
    const drawn = await drawFor(
      aViewerProfile({ skipsIntros: true, askStillWatchingAfter: 4, prefersBestCopy: false }),
    );

    expect(drawn.getByText('Playback')).toBeOnTheScreen();
    expect(drawn.getByRole('button', { name: 'Skip intros automatically, On' })).toHaveProp(
      'hasTVPreferredFocus',
      true,
    );
    expect(
      drawn.getByRole('button', { name: 'Ask if you’re still watching, 4 episodes' }),
    ).toBeOnTheScreen();
    expect(drawn.getByRole('button', { name: 'Prefer the best version, Off' })).toBeOnTheScreen();
  });

  it('turns skipping intros and preferring the best version over at once', async () => {
    const drawn = await drawFor(aViewerProfile({ skipsIntros: false, prefersBestCopy: true }));

    await userEvent.press(drawn.getByRole('button', { name: 'Skip intros automatically, Off' }));

    expect(mockChange).toHaveBeenLastCalledWith({ skipsIntros: true });

    await userEvent.press(drawn.getByRole('button', { name: 'Prefer the best version, On' }));

    expect(mockChange).toHaveBeenLastCalledWith({ prefersBestCopy: false });
  });

  it('chooses how many episodes play before asking, and goes back with the remote on it', async () => {
    const drawn = await drawFor(aViewerProfile({ askStillWatchingAfter: 4 }));

    await userEvent.press(
      drawn.getByRole('button', { name: 'Ask if you’re still watching, 4 episodes' }),
    );

    expect(drawn.getByRole('button', { name: '4 episodes' })).toHaveProp(
      'hasTVPreferredFocus',
      true,
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Never' }));

    expect(mockChange).toHaveBeenLastCalledWith({ askStillWatchingAfter: 0 });
    expect(
      drawn.getByRole('button', { name: 'Ask if you’re still watching, 4 episodes' }),
    ).toHaveProp('hasTVPreferredFocus', true);
  });

  it('offers no skipping of intros on a server too old to keep it', async () => {
    jest.mocked(useServerHas).mockReturnValue(false);
    const drawn = await drawFor(aViewerProfile());

    expect(drawn.queryByRole('button', { name: /Skip intros automatically/u })).toBeNull();
    expect(drawn.getByRole('button', { name: /Prefer the best version/u })).toBeOnTheScreen();
  });

  it('offers no preferring the best version where there is no linked server', async () => {
    jest.mocked(useHasLinkedServers).mockReturnValue(false);
    const drawn = await drawFor(aViewerProfile());

    expect(drawn.queryByRole('button', { name: /Prefer the best version/u })).toBeNull();
    expect(drawn.getByRole('button', { name: /Skip intros automatically/u })).toBeOnTheScreen();
  });

  it('says so where the server would not keep a change', async () => {
    mockChange.mockResolvedValue(false);
    const drawn = await drawFor(aViewerProfile({ prefersBestCopy: false }));

    await userEvent.press(drawn.getByRole('button', { name: 'Prefer the best version, Off' }));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Playback', 'Couldn’t save your changes.');
    });
  });

  it('goes back a step with Menu, then closes', async () => {
    const onClose = jest.fn();
    const drawn = await drawFor(aViewerProfile({ askStillWatchingAfter: 4 }), onClose);

    await userEvent.press(
      drawn.getByRole('button', { name: 'Ask if you’re still watching, 4 episodes' }),
    );
    await pressMenu();

    expect(drawn.getByText('Playback')).toBeOnTheScreen();
    expect(onClose).not.toHaveBeenCalled();

    await pressMenu();

    expect(onClose).toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(WhileWatchingPanel.displayName).toBe('WhileWatchingPanel');
  });
});
