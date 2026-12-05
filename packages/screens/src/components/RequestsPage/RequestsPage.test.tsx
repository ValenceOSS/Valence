import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAShell } from '@ValenceScreens/testing/renderInAShell';
import { RequestsPage } from './RequestsPage';
import type { CatalogueGridProps } from './components/CatalogueGrid/CatalogueGrid.types';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';

const drawn = vi.hoisted((): { browsing: CatalogueGridProps['browsing'] | null } => ({
  browsing: null,
}));

const requestable = vi.hoisted((): { kinds: string[] } => ({ kinds: [] }));
const held = vi.hoisted((): { permissions: string[] | null } => ({ permissions: null }));

vi.mock('@ValenceClient/session/fetchMyPermissions', () => ({
  fetchMyPermissions: () =>
    held.permissions === null
      ? Promise.reject(new Error('unreachable'))
      : Promise.resolve({ permissions: held.permissions, isAdministrator: false }),
}));

vi.mock('@ValenceClient/requests/fetchRequests', () => ({
  fetchRequestsAvailability: () => Promise.resolve({ isEnabled: true, kinds: requestable.kinds }),
  fetchRequestsOverview: vi.fn(),
}));

vi.mock('@ValenceClient/requests/fetchAskable', () => ({
  fetchDiscover: () =>
    Promise.resolve({
      shelves: [],
      studios: [
        {
          id: '2',
          name: 'Walt Disney Pictures',
          logoUrl: 'https://image/disney.png',
          lightLogoUrl: 'https://image/disney-light.png',
        },
      ],
    }),
}));

vi.mock('./components/CatalogueGrid/CatalogueGrid', () => ({
  CatalogueGrid: ({ browsing }: CatalogueGridProps) => {
    drawn.browsing = browsing;

    return <p>a grid</p>;
  },
}));

vi.mock('./components/RequestsList/RequestsList', () => ({
  RequestsList: () => <p>your requests</p>,
}));

beforeEach(() => {
  requestable.kinds = ['film', 'series', 'artist', 'album', 'book'];
  drawn.browsing = null;
  held.permissions = null;
  window.history.replaceState(null, '', '/requests');
});

describe('RequestsPage', () => {
  it('opens on Discover, with no row of tabs of its own — the bar chooses the view', async () => {
    renderInAShell(<RequestsPage />);

    expect(await screen.findByRole('button', { name: 'Walt Disney Pictures' })).toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });

  it('shows Discover in place of a view of a kind no library takes requests for', async () => {
    requestable.kinds = ['film'];
    window.history.replaceState(null, '', '/requests?view=music');

    renderInAShell(<RequestsPage />);

    expect(await screen.findByRole('button', { name: 'Walt Disney Pictures' })).toBeInTheDocument();
  });

  it('searches Discover for the words the address names, and goes back to the shelves', async () => {
    window.history.replaceState(null, '', '/requests?view=find%3Adune');

    renderInAShell(<RequestsPage />);

    expect(await screen.findByRole('heading', { name: 'Results for “dune”' })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search Discover' })).toHaveValue('dune');

    await userEvent.click(screen.getByRole('button', { name: 'Back to Discover' }));

    expect(await screen.findByRole('button', { name: 'Walt Disney Pictures' })).toBeInTheDocument();
  });

  it('shows everything a search found of the kind the address names, and goes back', async () => {
    window.history.replaceState(null, '', '/requests?view=found%3Aseries%3Adune');

    renderInAShell(<RequestsPage />);

    expect(await screen.findByRole('heading', { name: 'Shows for “dune”' })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search Discover' })).toHaveValue('dune');
    expect(drawn.browsing).toEqual({ kind: 'series', query: 'dune' });

    await userEvent.click(screen.getByRole('button', { name: 'Back to results' }));

    expect(await screen.findByRole('heading', { name: 'Results for “dune”' })).toBeInTheDocument();
  });

  it('shows the whole list the address names', async () => {
    window.history.replaceState(null, '', '/requests?view=film%3Apopular');

    renderInAShell(<RequestsPage />);

    expect(await screen.findByText('a grid')).toBeInTheDocument();
    expect(drawn.browsing).toEqual({ kind: 'film', list: 'popular', studio: null });
  });

  it('heads a whole list with what it is', async () => {
    window.history.replaceState(null, '', '/requests?view=series:trending');

    renderInAShell(<RequestsPage />);

    expect(await screen.findByRole('heading', { name: 'Trending series' })).toBeInTheDocument();
  });

  it('names the studio whose films are showing', async () => {
    window.history.replaceState(null, '', '/requests?view=film:popular:2');

    renderInAShell(<RequestsPage />);

    expect(
      await screen.findByRole('heading', { name: 'Walt Disney Pictures films' }),
    ).toBeInTheDocument();
  });

  it('shows Discover where the address asks for music, which is asked for in the music section', async () => {
    window.history.replaceState(null, '', '/requests?view=music');

    renderInAShell(<RequestsPage />);

    expect(await screen.findByRole('button', { name: 'Walt Disney Pictures' })).toBeInTheDocument();
  });

  it('shows books to ask for where the address asks for them', async () => {
    window.history.replaceState(null, '', '/requests?view=books');

    renderInAShell(<RequestsPage />);

    expect(await screen.findByRole('textbox', { name: 'Search for a book' })).toBeInTheDocument();
  });

  it('shows your own requests where the address asks for them', async () => {
    window.history.replaceState(null, '', '/requests?view=mine');

    renderInAShell(<RequestsPage />);

    expect(await screen.findByText('your requests')).toBeInTheDocument();
  });

  it('tells somebody who may not ask so, and who could change it, rather than searching', async () => {
    held.permissions = ['library.view'];

    renderInAShell(<RequestsPage />, { watcher: aViewerProfile({ mayRequest: false }) });

    expect(await screen.findByRole('heading', { name: 'Requesting is off' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'Whoever owns this account can turn it on for your profile, under Profiles.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });

  it('sends somebody whose role may not ask to an administrator', async () => {
    held.permissions = ['library.view'];

    renderInAShell(<RequestsPage />);

    expect(
      await screen.findByText('An administrator can turn it on for your account.'),
    ).toBeInTheDocument();
  });

  it('lets somebody who may ask for music alone in', async () => {
    held.permissions = ['requests.askMusic'];

    renderInAShell(<RequestsPage />);

    expect(await screen.findByRole('button', { name: 'Walt Disney Pictures' })).toBeInTheDocument();
  });
});
