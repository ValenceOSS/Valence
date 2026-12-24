import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAShell } from '@ValenceScreens/testing/renderInAShell';
import type {
  HomePreferences,
  HomePreferencesChange,
} from '@ValenceContracts/schemas/HomePreferences';
import { HomePanel } from './HomePanel';

type Asked = HomePreferencesChange | ((was: HomePreferences) => HomePreferencesChange);

const serverHas = vi.hoisted(() => vi.fn<(feature: string) => boolean | null>());

const stocked = vi.hoisted(() =>
  vi.fn(() => ({ films: true, shows: false, books: false, music: true, audiobooks: false })),
);

const home = vi.hoisted(() => {
  const state: {
    preferences: HomePreferences | null;
    isUnreadable: boolean;
    readAgain: ReturnType<typeof vi.fn<() => void>>;
    change: ReturnType<typeof vi.fn<(asked: Asked) => Promise<boolean>>>;
  } = {
    preferences: null,
    isUnreadable: false,
    readAgain: vi.fn<() => void>(),
    change: vi.fn<(asked: Asked) => Promise<boolean>>(),
  };

  return state;
});

const fetchLibraries = vi.hoisted(() =>
  vi.fn<() => Promise<{ id: string; name: string; kind: string; linkedServerId?: string }[]>>(),
);

const fetchFacets = vi.hoisted(() => vi.fn());

const fetchProfiles = vi.hoisted(() => vi.fn(() => Promise.resolve([])));

const notify = vi.hoisted(() => ({ failed: vi.fn() }));

vi.mock('@ValenceClient/about/useServerHas', () => ({ useServerHas: serverHas }));
vi.mock('@ValenceClient/library/useStockedKinds', () => ({ useStockedKinds: stocked }));
vi.mock('@ValenceLabs/core/components/Toast/failed', () => ({ failed: notify.failed }));
vi.mock('@ValenceClient/home/useHomePreferences', () => ({ useHomePreferences: () => home }));
vi.mock('@ValenceClient/library/fetchLibrary', () => ({ fetchLibraries }));
vi.mock('@ValenceClient/library/fetchFacets', () => ({ fetchFacets }));
vi.mock('@ValenceClient/profiles/fetchProfiles', () => ({ fetchProfiles }));
vi.mock('@ValenceClient/linking/useOriginOf', () => ({
  useOriginOf: () => (libraryId: string) =>
    libraryId === 'their-anime' ? { id: 'friend', name: 'Friend’s server' } : null,
}));
vi.mock('@ValenceScreens/linking/useCardOrigin', () => ({
  useCardOrigin: () => () => ({}),
}));

const KEPT_OFF: HomePreferences = {
  leftOutLibraryIds: ['anime'],
  leftOutGenres: [],
  leftOutSections: [],
};

/**
 * What the change last asked for would make of what is kept off now.
 *
 * @returns The change.
 */
const lastChange = (): HomePreferencesChange => {
  const asked = home.change.mock.calls.at(-1)?.[0];

  return typeof asked === 'function' ? asked(KEPT_OFF) : (asked ?? {});
};

beforeEach(() => {
  serverHas.mockReset().mockReturnValue(true);
  home.preferences = KEPT_OFF;
  home.isUnreadable = false;
  home.change.mockReset().mockResolvedValue(true);
  fetchLibraries.mockReset().mockResolvedValue([
    { id: 'films', name: 'Films', kind: 'movies' },
    { id: 'anime', name: 'Anime', kind: 'anime' },
    { id: 'music', name: 'Music', kind: 'music' },
    { id: 'their-anime', name: 'Anime', kind: 'anime', linkedServerId: 'friend' },
  ]);
  fetchFacets.mockReset().mockResolvedValue({
    genres: ['Animation', 'Drama'],
    decades: [],
    maxRating: 10,
    audioLanguages: [],
    audioCodecs: [],
    audioChannels: [],
    occasions: [],
  });
});

describe('HomePanel', () => {
  it('draws nothing where the server cannot keep anything off the home page', () => {
    serverHas.mockReturnValue(false);

    renderInAShell(<HomePanel />);

    expect(screen.queryByRole('heading', { name: 'Home page' })).not.toBeInTheDocument();
  });

  it('has a switch for each library of films and programmes, on where it is shown', async () => {
    renderInAShell(<HomePanel />);

    expect(await screen.findByRole('switch', { name: 'Show Films on home' })).toBeChecked();
    expect(screen.getAllByRole('switch', { name: 'Show Anime on home' })[0]).not.toBeChecked();
    expect(screen.getAllByRole('switch', { name: 'Show Music on home' })).toHaveLength(1);
  });

  it('puts a linked server’s libraries under its name', async () => {
    renderInAShell(<HomePanel />);

    expect(await screen.findByText('Friend’s server')).toBeInTheDocument();
    expect(screen.getByText('This server')).toBeInTheDocument();
  });

  it('keeps a library off the home page when its switch is turned off', async () => {
    renderInAShell(<HomePanel />);

    await userEvent.click(await screen.findByRole('switch', { name: 'Show Films on home' }));

    expect(lastChange()).toEqual({ leftOutLibraryIds: ['anime', 'films'] });
  });

  it('brings a library back when its switch is turned on', async () => {
    renderInAShell(<HomePanel />);

    const [anime] = await screen.findAllByRole('switch', { name: 'Show Anime on home' });

    if (anime !== undefined) {
      await userEvent.click(anime);
    }

    expect(lastChange()).toEqual({ leftOutLibraryIds: [] });
  });

  it('says so where a change could not be kept', async () => {
    home.change.mockResolvedValue(false);

    renderInAShell(<HomePanel />);

    await userEvent.click(await screen.findByRole('switch', { name: 'Show Films on home' }));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith(
        'Couldn’t save your home page settings. Try again.',
      );
    });
  });

  it('writes out the genres left off, and none where there are none', async () => {
    home.preferences = { leftOutLibraryIds: [], leftOutGenres: ['Animation'], leftOutSections: [] };

    const { unmount } = renderInAShell(<HomePanel />);

    expect(await screen.findByRole('combobox', { name: 'Genres to leave off' })).toHaveTextContent(
      'Animation',
    );

    unmount();
    home.preferences = { leftOutLibraryIds: [], leftOutGenres: [], leftOutSections: [] };
    renderInAShell(<HomePanel />);

    expect(await screen.findByRole('combobox', { name: 'Genres to leave off' })).toHaveTextContent(
      'None',
    );
  });

  it('keeps a genre off the home page when it is ticked', async () => {
    home.preferences = { leftOutLibraryIds: [], leftOutGenres: [], leftOutSections: [] };

    renderInAShell(<HomePanel />);

    await userEvent.click(await screen.findByRole('combobox', { name: 'Genres to leave off' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Drama' }));

    expect(lastChange()).toEqual({ leftOutGenres: ['Drama'] });
  });

  it('offers music and audiobooks only where the server has them', async () => {
    renderInAShell(<HomePanel />);

    expect(await screen.findByRole('switch', { name: 'Show Music on home' })).toBeChecked();
    expect(screen.queryByRole('switch', { name: 'Show Audiobooks on home' })).toBeNull();
  });

  it('lists music with this server’s libraries, not under a linked server', async () => {
    renderInAShell(<HomePanel />);

    const music = await screen.findByRole('switch', { name: 'Show Music on home' });
    const films = await screen.findByRole('switch', { name: 'Show Films on home' });

    expect(films.compareDocumentPosition(music) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      music.compareDocumentPosition(await screen.findByText('Friend’s server')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('still offers music where this server has no films or programmes of its own', async () => {
    fetchLibraries.mockResolvedValue([
      { id: 'music', name: 'Music', kind: 'music' },
      { id: 'their-anime', name: 'Anime', kind: 'anime', linkedServerId: 'friend' },
    ]);

    renderInAShell(<HomePanel />);

    expect(await screen.findByRole('switch', { name: 'Show Music on home' })).toBeInTheDocument();
    expect(await screen.findByText('This server')).toBeInTheDocument();
  });

  it('keeps music off the home page when its switch is turned off', async () => {
    renderInAShell(<HomePanel />);

    await userEvent.click(await screen.findByRole('switch', { name: 'Show Music on home' }));

    expect(lastChange()).toEqual({ leftOutSections: ['music'] });
  });

  it('offers no music or audiobooks on a server that cannot keep them off', async () => {
    serverHas.mockImplementation((feature) => feature === 'home.leavesOut');

    renderInAShell(<HomePanel />);

    await screen.findByRole('combobox', { name: 'Genres to leave off' });

    expect(screen.queryByRole('switch', { name: 'Show Music on home' })).toBeNull();
  });

  it('says so where what is kept off could not be read, rather than waiting on it', async () => {
    home.preferences = null;
    home.isUnreadable = true;

    renderInAShell(<HomePanel />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load that.');

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(home.readAgain).toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HomePanel.displayName).toBe('HomePanel');
  });
});
