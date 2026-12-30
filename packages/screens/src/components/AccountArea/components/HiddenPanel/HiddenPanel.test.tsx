import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAShell } from '@ValenceScreens/testing/renderInAShell';
import { HiddenPanel } from './HiddenPanel';
import type { Hidden } from '@ValenceContracts/schemas/Hidden';
import type { HiddenSubject } from '@ValenceClient/library/fetchHidden';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

const fetchHidden = vi.fn<() => Promise<Hidden[]>>();
const setHidden = vi.fn<(subject: HiddenSubject, isHidden: boolean) => Promise<boolean>>();

vi.mock('@ValenceClient/library/fetchHidden', () => ({
  fetchHidden: () => fetchHidden(),
  setHidden: (subject: HiddenSubject, isHidden: boolean) => setHidden(subject, isHidden),
}));

const fetchLibraries = vi.hoisted(() =>
  vi.fn<
    () => Promise<{ id: string; name: string; kind: string; linkedServerId?: string | null }[]>
  >(),
);

vi.mock('@ValenceClient/library/fetchLibrary', () => ({ fetchLibraries }));

const fetchProfiles = vi.hoisted(() => vi.fn(() => Promise.resolve([])));

vi.mock('@ValenceClient/profiles/fetchProfiles', () => ({ fetchProfiles }));

const NORTHSIDE = '00000000-0000-4000-8000-00000000c0de';

vi.mock('@ValenceClient/linking/fetchLinkedServerFaces', () => ({
  fetchLinkedServerFaces: () =>
    Promise.resolve([
      {
        id: '00000000-0000-4000-8000-00000000c0de',
        name: 'Northside',
        colour: '#3a7be8',
        isReachable: true,
        takesRequests: false,
        pictureAt: null,
      },
    ]),
}));

const WATCHER: ViewerProfile = {
  id: 'profile-1',
  name: 'Dan',
  colour: '#e8503a',
  avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  showsOnScreen: true,
  language: null,
  isOwner: true,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  mayRequest: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const entry = (overrides: Partial<Hidden> = {}): Hidden => ({
  kind: 'item',
  subjectId: 'media-1',
  title: 'Arrival',
  hiddenAt: '2026-09-01T00:00:00.000Z',
  artworkMediaId: null,
  libraryKind: null,
  libraryFlavour: null,
  ...overrides,
});

const draw = () => renderInAShell(<HiddenPanel />, { watcher: WATCHER });

beforeEach(() => {
  fetchHidden.mockReset().mockResolvedValue([]);
  setHidden.mockReset().mockResolvedValue(true);
  fetchLibraries.mockReset().mockResolvedValue([
    { id: 'library-1', name: 'Shows', kind: 'shows' },
    { id: 'library-2', name: 'Films', kind: 'movies' },
  ]);
});

describe('HiddenPanel', () => {
  it('sets a linked server’s libraries apart under its name, after this server’s own', async () => {
    fetchLibraries.mockResolvedValue([
      { id: 'library-1', name: 'Shows', kind: 'shows' },
      { id: 'library-3', name: 'Cartoons', kind: 'shows', linkedServerId: NORTHSIDE },
    ]);

    draw();

    expect(await screen.findByText('Northside')).toBeInTheDocument();
    expect(screen.getByText('This server')).toBeInTheDocument();
    expect(
      screen.getByText('This server').compareDocumentPosition(screen.getByText('Northside')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('holds libraries and titles in cards of their own', async () => {
    draw();

    expect(await screen.findByRole('heading', { name: 'Libraries' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Single titles' })).toBeInTheDocument();
  });

  it('gives each kind of library the server holds a tab, opening on the first where nothing is hidden', async () => {
    draw();

    expect(await screen.findByRole('tab', { name: 'Movies', selected: true })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Shows', selected: false })).toBeInTheDocument();
  });

  it('opens on the first kind with something hidden', async () => {
    fetchHidden.mockResolvedValue([
      entry({ kind: 'series', subjectId: 'series-1', title: 'Curb', libraryKind: 'shows' }),
    ]);

    draw();

    expect(await screen.findByRole('tab', { name: 'Shows', selected: true })).toBeInTheDocument();
    expect(await screen.findByText('Curb')).toBeInTheDocument();
  });

  it('shows only the titles of the kind chosen', async () => {
    const user = userEvent.setup();

    fetchHidden.mockResolvedValue([
      entry({ libraryKind: 'movies' }),
      entry({ kind: 'series', subjectId: 'series-1', title: 'Curb', libraryKind: 'shows' }),
    ]);

    draw();

    expect(await screen.findByText('Arrival')).toBeInTheDocument();
    expect(screen.queryByText('Curb')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Shows' }));

    expect(await screen.findByText('Curb')).toBeInTheDocument();
    expect(screen.queryByText('Arrival')).not.toBeInTheDocument();
  });

  it('puts a title of no known kind under the first kind shown', async () => {
    fetchHidden.mockResolvedValue([entry({ libraryKind: 'holograms' })]);

    draw();

    expect(await screen.findByRole('tab', { name: 'Movies', selected: true })).toBeInTheDocument();
    expect(screen.getByText('Arrival')).toBeInTheDocument();
  });

  it('draws no tabs where the server holds one kind', async () => {
    fetchLibraries.mockResolvedValue([{ id: 'library-2', name: 'Films', kind: 'movies' }]);

    draw();

    expect(
      await screen.findByRole('button', { name: 'Hide the Films library' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });

  it('names each thing that has been hidden', async () => {
    fetchHidden.mockResolvedValue([entry(), entry({ subjectId: 'media-2', title: 'Heat' })]);

    draw();

    expect(await screen.findByText('Arrival')).toBeInTheDocument();
    expect(await screen.findByText('Heat')).toBeInTheDocument();
  });

  it('marks a whole programme, and leaves a hidden library to its tile', async () => {
    fetchHidden.mockResolvedValue([
      entry({ kind: 'series', subjectId: 'series-1', title: 'Curb' }),
      entry({ kind: 'library', subjectId: 'library-1', title: 'Shows' }),
    ]);

    draw();

    expect(await screen.findByText('Programme')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Unhide Shows' })).not.toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: 'Show the Shows library again' }),
    ).toBeInTheDocument();
  });

  it('draws a poster for each, a programme’s from one of its episodes', async () => {
    fetchHidden.mockResolvedValue([
      entry({ artworkMediaId: 'media-1' }),
      entry({ kind: 'series', subjectId: 'series-1', title: 'Curb', artworkMediaId: 'episode-1' }),
    ]);

    const { container } = draw();

    await screen.findByText('Curb');

    const sources = [...container.querySelectorAll('img')].map((one) => one.getAttribute('src'));

    expect(sources.some((src) => src?.includes('media-1') === true)).toBe(true);
    expect(sources.some((src) => src?.includes('episode-1') === true)).toBe(true);
  });

  it('offers a way back for each of them', async () => {
    fetchHidden.mockResolvedValue([entry()]);

    draw();

    expect(await screen.findByRole('button', { name: 'Unhide Arrival' })).toBeInTheDocument();
  });

  it('brings one back when asked, naming what it is bringing back', async () => {
    const user = userEvent.setup();

    fetchHidden.mockResolvedValue([
      entry({ kind: 'series', subjectId: 'series-1', title: 'Curb' }),
    ]);

    draw();

    await user.click(await screen.findByRole('button', { name: 'Unhide Curb' }));

    await waitFor(() => {
      expect(setHidden).toHaveBeenCalledWith({ kind: 'series', subjectId: 'series-1' }, false);
    });
  });

  it('takes the row away at once rather than waiting for the server', async () => {
    const user = userEvent.setup();

    setHidden.mockReturnValue(new Promise(() => {}));
    fetchHidden.mockResolvedValue([entry()]);

    draw();

    await user.click(await screen.findByRole('button', { name: 'Unhide Arrival' }));

    await waitFor(() => {
      expect(screen.queryByText('Arrival')).not.toBeInTheDocument();
    });
  });

  it('explains how something gets here when nothing has', async () => {
    draw();

    expect(await screen.findByText(/You haven’t hidden anything/i)).toBeInTheDocument();
  });

  it('says so when the list could not be read', async () => {
    fetchHidden.mockRejectedValue(new Error('no'));

    draw();

    expect(await screen.findByText(/Couldn’t load your hidden items/i)).toBeInTheDocument();
  });
});

describe('hiding a whole library', () => {
  it('offers every library, since a viewer never meets one anywhere else', async () => {
    draw();

    expect(
      await screen.findByRole('button', { name: 'Hide the Shows library' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hide the Films library' })).toBeInTheDocument();
  });

  it('asks before hiding one, naming what goes with it', async () => {
    const user = userEvent.setup();

    draw();

    await user.click(await screen.findByRole('button', { name: 'Hide the Shows library' }));

    expect(await screen.findByText('Hide Shows?')).toBeInTheDocument();
    expect(await screen.findByText(/Everything in it is hidden/i)).toBeInTheDocument();
  });

  it('hides it once somebody agrees', async () => {
    const user = userEvent.setup();

    draw();

    await user.click(await screen.findByRole('button', { name: 'Hide the Shows library' }));
    await user.click(await screen.findByRole('button', { name: 'Hide it' }));

    await waitFor(() => {
      expect(setHidden).toHaveBeenCalledWith({ kind: 'library', subjectId: 'library-1' }, true);
    });
  });

  it('brings one back without asking, an undoing needing no ceremony', async () => {
    const user = userEvent.setup();

    fetchHidden.mockResolvedValue([
      entry({ kind: 'library', subjectId: 'library-1', title: 'Shows' }),
    ]);

    draw();

    await user.click(await screen.findByRole('button', { name: 'Show the Shows library again' }));

    await waitFor(() => {
      expect(setHidden).toHaveBeenCalledWith({ kind: 'library', subjectId: 'library-1' }, false);
    });
  });

  it('copes with a server that has no libraries yet', async () => {
    fetchLibraries.mockResolvedValue([]);

    draw();

    expect(await screen.findByRole('heading', { name: 'Single titles' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Libraries' })).not.toBeInTheDocument();
  });
});
