import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { answerMusicRequests } from '@ValenceScreens/testing/answerMusicRequests';
import { aRadioStation } from '@ValenceScreens/testing/aRadioStation';
import { RadioView } from './RadioView';

vi.mock('@ValenceClient/radio/usePlayStation', () => ({ usePlayStation: () => vi.fn() }));
vi.mock('@ValenceScreens/radio/useFavouriteStation', () => ({
  useFavouriteStation: () => vi.fn(),
}));

const ALBUM = {
  id: '00000000-0000-4000-8000-000000000001',
  libraryId: '00000000-0000-4000-8000-000000000002',
  title: 'Album',
  artist: { id: '00000000-0000-4000-8000-000000000003', name: 'Artist' },
  year: 2023,
  genres: ['Jazz', 'jazz', 'Soul'],
  hasArtwork: true,
  isCompilation: false,
  trackCount: 1,
  durationSeconds: 60,
  sizeBytes: 1,
  isExplicit: false,
  addedAt: '2026-09-23T00:00:00.000Z',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('RadioView', () => {
  it('lays out a profile’s stations, ones for the genre it plays most named as its library names it, and the directory’s', async () => {
    const requests = answerMusicRequests({
      '/api/radio/mine': {
        favourites: [aRadioStation({ key: 'f', name: 'Fave FM', isFavourite: true })],
        recent: [],
        own: [aRadioStation({ key: 'o', name: 'Own FM', isOwn: true })],
      },
      '/api/radio/browse': {
        tags: ['jazz'],
        countries: [{ code: 'GB', name: 'United Kingdom' }],
      },
      '/api/music/albums': { albums: [ALBUM] },
      '/api/radio/stations': { stations: [aRadioStation({ key: 'p', name: 'Popular FM' })] },
    });

    vi.stubGlobal('fetch', requests);
    renderInAnAddress(<RadioView />);

    expect(
      await screen.findByRole('region', { name: 'Your favourite stations' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('region', { name: 'Jazz stations for you' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('region', { name: 'Most listened to' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Rising' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Stations you added' })).toBeInTheDocument();
    expect(
      requests.mock.calls.some(
        ([asked]) => typeof asked === 'string' && asked.includes('tag=jazz'),
      ),
    ).toBe(true);
  });

  it('starts in the profile’s country, and can keep the one chosen as its own', async () => {
    const requests = answerMusicRequests({
      '/api/radio/mine': { favourites: [], recent: [], own: [] },
      '/api/radio/browse': {
        tags: [],
        countries: [
          { code: 'GB', name: 'United Kingdom' },
          { code: 'SE', name: 'Sweden' },
        ],
      },
      '/api/music/albums': { albums: [] },
      '/api/music/preferences': {
        country: null,
        homeCountry: 'GB',
        order: [],
        hidden: [],
        hero: null,
        heroLeavesOutRequests: true,
        blockedArtists: [],
        blockedGenres: [],
      },
      '/api/radio/stations': { stations: [aRadioStation({ name: 'Local FM' })] },
    });

    vi.stubGlobal('fetch', requests);

    renderInAnAddress(<RadioView />);

    expect(await screen.findByText('United Kingdom')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Choose a country' }));
    await userEvent.click(
      await screen.findByRole('menuitemcheckbox', {
        name: 'Remember United Kingdom as my country',
      }),
    );

    expect(
      requests.mock.calls.some(([url]) => typeof url === 'string' && url.includes('country=GB')),
    ).toBe(true);
    expect(requests).toHaveBeenCalledWith(
      '/api/music/preferences',
      expect.objectContaining({ method: 'PATCH', body: '{"country":"GB"}' }),
    );
  });

  it('offers real genres in alphabetical order, none of the directory’s places or odd tags', async () => {
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/radio/mine': { favourites: [], recent: [], own: [] },
        '/api/radio/browse': { tags: ['usa', 'united states', 'pop', 'music'], countries: [] },
        '/api/music/albums': { albums: [] },
        '/api/radio/stations': { stations: [] },
      }),
    );

    renderInAnAddress(<RadioView />);

    await userEvent.click(screen.getByRole('button', { name: 'Choose a genre' }));

    const named = (await screen.findAllByRole('menuitemradio'))
      .map((item) => item.textContent)
      .slice(1);

    expect(named).toContain('Pop');
    expect(named).toContain('Jazz');
    expect(named).not.toContain('Usa');
    expect(named).not.toContain('Music');
    expect(named).toEqual([...named].sort((one, other) => one.localeCompare(other)));
  });

  it('searches the directory', async () => {
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/radio/mine': { favourites: [], recent: [], own: [] },
        '/api/radio/browse': { tags: [], countries: [] },
        '/api/music/albums': { albums: [] },
        '/api/radio/stations': { stations: [aRadioStation({ name: 'Found FM' })] },
      }),
    );

    renderInAnAddress(<RadioView />);

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search stations' }), 'found', {
      delay: null,
    });

    expect(await screen.findByRole('region', { name: 'Stations found' })).toBeInTheDocument();
  });

  it('says so where the stations could not be read', async () => {
    vi.stubGlobal(
      'fetch',
      answerMusicRequests({
        '/api/radio/mine': { favourites: [], recent: [], own: [] },
        '/api/radio/stations': { status: 502, body: {} },
      }),
    );

    renderInAnAddress(<RadioView />);

    expect(await screen.findByText(/^The stations could not be read\./u)).toBeInTheDocument();
  });

  it('opens the way to add a station', async () => {
    vi.stubGlobal('fetch', answerMusicRequests());

    renderInAnAddress(<RadioView />);

    await userEvent.click(screen.getByRole('button', { name: 'Add station' }));

    expect(await screen.findByRole('dialog', { name: 'Add a station' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RadioView.displayName).toBe('RadioView');
  });
});
