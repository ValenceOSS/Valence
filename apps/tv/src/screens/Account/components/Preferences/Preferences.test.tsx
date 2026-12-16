import { createRef } from 'react';
import { act, render, userEvent } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHomePreferences } from '@ValenceClient/home/useHomePreferences';
import { fetchPluginContributions } from '@ValenceClient/plugins/fetchPluginContributions';
import { choosePluginTheme } from '@ValenceClient/plugins/pluginThemeChoice';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { aLibrary } from '@ValenceClient/testing/aLibrary';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { somePluginContributions } from '@ValenceClient/testing/somePluginContributions';
import { Preferences } from '@ValenceTv/screens/Account/components/Preferences/Preferences';
import { letTheCacheSettle } from '@ValenceTv/testing/letTheCacheSettle';
import type { View } from 'react-native';
import type { HomePreferences } from '@ValenceContracts/schemas/HomePreferences';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { PreferencesPanel } from '@ValenceTv/screens/Account/components/Preferences/Preferences.types';

jest.mock('@ValenceClient/about/useServerHas');

jest.mock('@ValenceClient/home/useHomePreferences');

jest.mock('@ValenceClient/plugins/fetchPluginContributions', () => ({
  fetchPluginContributions: jest.fn(),
}));

const FILMS = '00000000-0000-4000-8000-0000000000a1';

const SHOWS = '00000000-0000-4000-8000-0000000000a2';

/**
 * Draws the preferences in a cache that already holds the profile watching and two home libraries.
 *
 * @param options - The profile, what its home page keeps off, the language and what opening tells.
 * @returns What was drawn.
 */
const drawFor = async ({
  profile = aViewerProfile(),
  kept = { leftOutLibraryIds: [], leftOutGenres: [], leftOutSections: [] },
  language = 'fr',
  isTurningNextTime = false,
  onOpen = jest.fn(),
}: {
  profile?: ViewerProfile;
  kept?: HomePreferences | null;
  language?: string;
  isTurningNextTime?: boolean;
  onOpen?: (panel: PreferencesPanel) => void;
} = {}) => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });

  cache.setQueryData(profileQueries.watching().queryKey, profile);
  cache.setQueryData(libraryQueries.all().queryKey, [
    aLibrary({ id: FILMS, name: 'Films' }),
    aLibrary({ id: SHOWS, name: 'Shows', kind: 'shows' }),
  ]);
  cache.setQueryData(libraryQueries.facets().queryKey, {
    genres: ['Drama'],
    decades: [],
    maxRating: 0,
    audioLanguages: [],
    audioCodecs: [],
    audioChannels: [],
    occasions: [],
  });
  jest.mocked(useHomePreferences).mockReturnValue({
    preferences: kept,
    isUnreadable: false,
    readAgain: jest.fn(),
    change: jest.fn(() => Promise.resolve(true)),
  });

  const drawn = await render(
    <QueryClientProvider client={cache}>
      <Preferences
        language={language}
        isTurningNextTime={isTurningNextTime}
        onOpen={onOpen}
        onFocus={jest.fn()}
        openers={{
          appearance: createRef<View>(),
          whileWatching: createRef<View>(),
          homePage: createRef<View>(),
        }}
      />
    </QueryClientProvider>,
  );

  await letTheCacheSettle(cache);

  return drawn;
};

beforeEach(() => {
  choosePluginTheme(null);
  jest.mocked(useServerHas).mockReturnValue(true);
  jest.mocked(fetchPluginContributions).mockResolvedValue(somePluginContributions());
});

describe('Preferences', () => {
  it('heads a row saying how each page is set', async () => {
    const drawn = await drawFor({
      profile: aViewerProfile({ skipsIntros: true, askStillWatchingAfter: 4 }),
    });

    expect(drawn.getByText('Preferences')).toBeOnTheScreen();
    expect(drawn.getByRole('button', { name: 'Appearance, Français' })).toBeOnTheScreen();
    expect(
      drawn.getByRole('button', {
        name: /^Playback, Skips intros\s+·\s+Asks after 4 episodes$/u,
      }),
    ).toBeOnTheScreen();
    expect(drawn.getByRole('button', { name: 'Home page, Every library' })).toBeOnTheScreen();
  });

  it('names a plugin theme beside the language once one is chosen, and says when it applies', async () => {
    const drawn = await drawFor();

    await act(() => {
      choosePluginTheme('night-sky/midnight');
    });

    expect(
      await drawn.findByRole('button', { name: /^Appearance, Midnight\s+·\s+Français$/u }),
    ).toBeOnTheScreen();
    expect(
      drawn.getByText('This theme is applied the next time you open Valence.'),
    ).toBeOnTheScreen();
  });

  it('says how many libraries show, and when the profile never asks if it is still watching', async () => {
    const drawn = await drawFor({
      profile: aViewerProfile({ skipsIntros: true, askStillWatchingAfter: 0 }),
      kept: { leftOutLibraryIds: [SHOWS], leftOutGenres: [], leftOutSections: [] },
    });

    expect(drawn.getByRole('button', { name: 'Home page, 1 of 2 libraries' })).toBeOnTheScreen();
    expect(
      drawn.getByRole('button', {
        name: /^Playback, Skips intros\s+·\s+Never asks if you’re still watching$/u,
      }),
    ).toBeOnTheScreen();
  });

  it('leaves out skipping intros and the home page on a server too old to keep them', async () => {
    jest.mocked(useServerHas).mockReturnValue(false);
    const drawn = await drawFor({ profile: aViewerProfile({ skipsIntros: true }) });

    expect(
      drawn.getByRole('button', { name: 'Playback, Asks after 4 episodes' }),
    ).toBeOnTheScreen();
    expect(drawn.queryByRole('button', { name: /Home page/u })).toBeNull();
  });

  it('says the layout turns the next time Valence opens, where it does', async () => {
    const drawn = await drawFor({ language: 'ar', isTurningNextTime: true });

    expect(drawn.getByText(/next time Valence opens/u)).toBeOnTheScreen();
  });

  it('opens each page', async () => {
    const onOpen = jest.fn();
    const drawn = await drawFor({ onOpen });

    await userEvent.press(drawn.getByRole('button', { name: /^Appearance/u }));
    await userEvent.press(drawn.getByRole('button', { name: /^Playback/u }));
    await userEvent.press(drawn.getByRole('button', { name: /^Home page/u }));

    expect(onOpen.mock.calls).toEqual([['appearance'], ['whileWatching'], ['homePage']]);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(Preferences.displayName).toBe('Preferences');
  });
});
