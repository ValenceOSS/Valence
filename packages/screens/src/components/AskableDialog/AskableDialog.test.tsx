import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aMediaRequest } from '@ValenceClient/testing/aMediaRequest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { AskableDialog } from './AskableDialog';
import type { CatalogueTitleDetail } from '@ValenceContracts/schemas/CatalogueTitle';
import { RequestFailed } from '@ValenceClient/query/RequestFailed';
import type * as Askable from '@ValenceClient/requests/fetchAskable';
import type * as Glimpse from '@ValenceClient/requests/askableWhileReading';
import type * as Details from '@ValenceClient/books/fetchBookDetails';
import type * as Requests from '@ValenceClient/requests/fetchMediaRequests';
import type { ProfilesOnOffer } from '@ValenceContracts/schemas/QualityProfile';
import type * as Linked from '@ValenceClient/linking/askLinkedServer';
import type { LinkedServerFace } from '@ValenceContracts/schemas/LinkSharing';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import { aRequestItem } from '@ValenceClient/testing/aRequestItem';
import { aLinkedServerFace } from '@ValenceClient/testing/aLinkedServerFace';
import { aStreamOffer } from '@ValenceClient/testing/aStreamOffer';

const fetchAskable = vi.fn<typeof Askable.fetchAskable>();
const requested = vi.hoisted((): { requests: MediaRequest[] } => ({ requests: [] }));
const askForMedia = vi.fn<typeof Requests.askForMedia>();
const joinMediaRequest = vi.fn<typeof Requests.joinMediaRequest>();
const fetchProfilesOnOffer = vi.fn<() => Promise<ProfilesOnOffer>>();

const aQuality = (id: string, name: string) => ({ id, name, kind: 'video' as const });

vi.mock('@ValenceClient/requests/fetchRequests', () => ({
  fetchRequestsAvailability: () =>
    Promise.resolve({ isEnabled: true, kinds: ['film', 'series', 'artist', 'album', 'book'] }),
  fetchRequestsOverview: vi.fn(),
}));

const { mayStream, fetchStreamOffers, playStream } = vi.hoisted(() => ({
  mayStream: vi.fn(() => false),
  fetchStreamOffers: vi.fn(),
  playStream: vi.fn(),
}));

vi.mock('@ValenceClient/streams/useMayStream', () => ({ useMayStream: () => mayStream() }));

const maySongs = vi.hoisted(() => vi.fn(() => false));

vi.mock('@ValenceClient/requests/useMayRequestSongs', () => ({
  useMayRequestSongs: () => maySongs(),
}));
vi.mock('@ValenceClient/streams/fetchStreamOffers', () => ({ fetchStreamOffers }));
vi.mock('@ValenceClient/streams/playStream', () => ({ playStream }));

const askableWhileReading = vi.fn<typeof Glimpse.askableWhileReading>(() => null);

vi.mock('@ValenceClient/requests/askableWhileReading', () => ({
  askableWhileReading: (...given: Parameters<typeof Glimpse.askableWhileReading>) =>
    askableWhileReading(...given),
}));

vi.mock('@ValenceClient/requests/fetchAskable', () => ({
  fetchAskable: (...given: Parameters<typeof Askable.fetchAskable>) => fetchAskable(...given),
  searchAskable: () => Promise.resolve([]),
}));

const fetchBookDetails = vi.fn<typeof Details.fetchBookDetails>(() => Promise.resolve(null));

vi.mock('@ValenceClient/books/fetchBookDetails', () => ({
  fetchBookDetails: (...given: Parameters<typeof Details.fetchBookDetails>) =>
    fetchBookDetails(...given),
}));

vi.mock('@ValenceClient/requests/fetchProfiles', () => ({
  fetchProfilesOnOffer: () => fetchProfilesOnOffer(),
}));

const fetchLinkedServerFaces = vi.fn<() => Promise<LinkedServerFace[]>>();
const askLinkedServer = vi.fn<typeof Linked.askLinkedServer>();

vi.mock('@ValenceClient/linking/fetchLinkedServerFaces', () => ({
  fetchLinkedServerFaces: () => fetchLinkedServerFaces(),
}));

vi.mock('@ValenceClient/linking/askLinkedServer', () => ({
  askLinkedServer: (...given: Parameters<typeof Linked.askLinkedServer>) =>
    askLinkedServer(...given),
}));

vi.mock('@ValenceClient/profiles/fetchProfileList', () => ({
  fetchProfileList: () => Promise.resolve({ profiles: [], chosenProfileId: null }),
}));

vi.mock('@ValenceClient/session/auth', () => ({
  fetchSession: () =>
    Promise.resolve({ id: 'me', name: 'Me', email: 'me@valence.local', emailVerified: true }),
}));

vi.mock('@ValenceClient/requests/fetchMediaRequests', () => ({
  askForMedia: (...given: Parameters<typeof Requests.askForMedia>) => askForMedia(...given),
  joinMediaRequest: (...given: Parameters<typeof Requests.joinMediaRequest>) =>
    joinMediaRequest(...given),
  fetchMediaRequests: () => Promise.resolve(requested.requests),
  fetchSeriesSeasons: () =>
    Promise.resolve([
      { season: 1, episodeCount: 9, firstAired: '2022-02-18', standing: 'askable' },
      { season: 2, episodeCount: 10, firstAired: '2025-01-17', standing: 'askable' },
    ]),
}));

const ASKABLE = { status: 'askable', mediaId: null, requestId: null, requestState: null } as const;

/**
 * A title the catalogue describes, with anything a test cares about changed.
 */
const aTitle = (overrides: Partial<CatalogueTitleDetail> = {}): CatalogueTitleDetail => ({
  kind: 'film',
  id: '438631',
  musicBrainzId: null,
  title: 'Dune',
  subtitle: null,
  year: 2021,
  overview: 'Spice.',
  posterUrl: null,
  backdropUrl: null,
  logoUrl: null,
  genres: ['Science Fiction'],
  runtimeMinutes: 155,
  cast: [{ personId: 505710, name: 'Zendaya', role: 'Chani', photoUrl: null }],
  albums: [],
  authors: [],
  tracks: [],
  label: null,
  albumFacts: null,
  trailerKey: null,
  episodesOnTheWay: [],
  standing: ASKABLE,
  isStillReading: false,
  ...overrides,
});

beforeEach(() => {
  mayStream.mockReset().mockReturnValue(false);
  maySongs.mockReset().mockReturnValue(false);
  fetchStreamOffers.mockReset().mockResolvedValue({
    offers: [aStreamOffer({ id: 'best' })],
    problems: [],
  });
  playStream.mockReset().mockResolvedValue({ kind: 'ready', mediaId: 'streamed-1' });
  requested.requests = [];
  fetchAskable.mockReset().mockResolvedValue(aTitle());
  askableWhileReading.mockReset().mockReturnValue(null);
  askForMedia.mockReset().mockResolvedValue({ value: aMediaRequest(), refusal: null });
  joinMediaRequest.mockReset().mockResolvedValue({ value: aMediaRequest(), refusal: null });
  fetchProfilesOnOffer.mockReset().mockResolvedValue({ choices: [], forcedId: null });
  fetchLinkedServerFaces.mockReset().mockResolvedValue([]);
  askLinkedServer
    .mockReset()
    .mockResolvedValue({ value: { title: 'Dune', isNew: true }, refusal: null });
});

/**
 * Opens the dialog on the title given.
 */
const open = (asking = 'film:438631') => {
  const handlers = { onClose: vi.fn(), onOpen: vi.fn(), onPlay: vi.fn() };

  renderInAnAddress(<AskableDialog asking={asking} {...handlers} />);

  return handlers;
};

describe('AskableDialog', () => {
  it('draws an artist as a page of its own, with no dialog round it, where it is one', async () => {
    fetchAskable.mockResolvedValue(
      aTitle({ kind: 'artist', id: 'deezer-13', title: 'Elton John', subtitle: null }),
    );

    renderInAnAddress(
      <AskableDialog
        isPage
        asking="artist:deezer-13"
        onClose={vi.fn()}
        onOpen={vi.fn()}
        onPlay={vi.fn()}
      />,
    );

    expect(await screen.findByRole('heading', { name: 'Elton John' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('draws an album chosen from a list at once, with nothing to press until its page is read', () => {
    fetchAskable.mockReturnValue(new Promise(() => {}));
    askableWhileReading.mockReturnValue({
      kind: 'album',
      id: '8a103b36-a632-425f-8980-da934b0c1eb3',
      title: 'An Album',
      subtitle: 'A Band',
      year: 2017,
      posterUrl: null,
    });

    renderInAnAddress(
      <AskableDialog
        isPage
        asking="album:8a103b36-a632-425f-8980-da934b0c1eb3"
        onClose={vi.fn()}
        onOpen={vi.fn()}
        onPlay={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: 'An Album' })).toBeInTheDocument();
    expect(screen.getByText('A Band')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Request' })).not.toBeInTheDocument();
  });

  it('keeps the album’s head in place when the rest of its page arrives', async () => {
    let arrive: (title: CatalogueTitleDetail) => void = () => {};

    fetchAskable.mockReturnValue(
      new Promise((resolve) => {
        arrive = resolve;
      }),
    );
    askableWhileReading.mockReturnValue({
      kind: 'album',
      id: '8a103b36-a632-425f-8980-da934b0c1eb3',
      title: 'An Album',
      subtitle: 'A Band',
      year: 2017,
      posterUrl: null,
    });

    renderInAnAddress(
      <AskableDialog
        isPage
        asking="album:8a103b36-a632-425f-8980-da934b0c1eb3"
        onClose={vi.fn()}
        onOpen={vi.fn()}
        onPlay={vi.fn()}
      />,
    );

    const head = screen.getByRole('heading', { name: 'An Album' });

    arrive(
      aTitle({
        kind: 'album',
        id: '8a103b36-a632-425f-8980-da934b0c1eb3',
        musicBrainzId: '8a103b36-a632-425f-8980-da934b0c1eb3',
        title: 'An Album',
        subtitle: 'A Band',
        runtimeMinutes: null,
        cast: [],
        tracks: [{ disc: 1, number: 1, title: 'A Song', seconds: 200 }],
      }),
    );

    expect(await screen.findByText('A Song')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'An Album' })).toBe(head);
  });

  it('offers each song of an album still to be asked for on its own, where songs may be', async () => {
    maySongs.mockReturnValue(true);
    fetchAskable.mockResolvedValue(
      aTitle({
        kind: 'album',
        id: '8a103b36-a632-425f-8980-da934b0c1eb3',
        title: 'An Album',
        subtitle: 'A Band',
        runtimeMinutes: null,
        cast: [],
        tracks: [{ disc: 1, number: 1, title: 'A Song', seconds: 200 }],
      }),
    );

    open('album:8a103b36-a632-425f-8980-da934b0c1eb3');

    expect(await screen.findByRole('button', { name: 'Request A Song' })).toBeInTheDocument();
  });

  it('offers no song of an album already requested on its own', async () => {
    maySongs.mockReturnValue(true);
    fetchAskable.mockResolvedValue(
      aTitle({
        kind: 'album',
        id: '8a103b36-a632-425f-8980-da934b0c1eb3',
        title: 'An Album',
        subtitle: 'A Band',
        runtimeMinutes: null,
        cast: [],
        tracks: [{ disc: 1, number: 1, title: 'A Song', seconds: 200 }],
        standing: {
          status: 'requested',
          mediaId: null,
          requestId: '0b4f5b8e-6a59-4c39-9a5c-3c2c3a3f2f10',
          requestState: 'downloading',
        },
      }),
    );

    open('album:8a103b36-a632-425f-8980-da934b0c1eb3');

    expect(await screen.findByText('A Song')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Request A Song' })).not.toBeInTheDocument();
  });

  it('says why a title could not be read where the server said', async () => {
    fetchAskable.mockRejectedValue(
      new RequestFailed(
        '/api/requests/catalogue/title/album/x',
        503,
        false,
        'MusicBrainz is limiting how often Valence can ask. Try again in a minute.',
      ),
    );

    open('album:8a103b36-a632-425f-8980-da934b0c1eb3');

    expect(await screen.findByText(/MusicBrainz/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });

  it('shows a book with its author and subjects, and asks for it by its Open Library number', async () => {
    fetchAskable.mockResolvedValue(
      aTitle({
        kind: 'book',
        id: '21277329',
        title: 'Project Hail Mary',
        subtitle: 'Andy Weir',
        year: 2021,
        runtimeMinutes: null,
        genres: ['Science fiction'],
        cast: [],
        authors: ['Andy Weir'],
      }),
    );

    open('book:21277329');

    expect(await screen.findByRole('heading', { name: 'Project Hail Mary' })).toBeInTheDocument();
    expect(screen.getByText('Andy Weir · 2021')).toBeInTheDocument();
    expect(screen.getByText('Science fiction')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Request' })).toHaveAttribute(
        'aria-haspopup',
        'menu',
      );
    });
    await userEvent.click(screen.getByRole('button', { name: 'Request' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Ebook' }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith({
        kind: 'book',
        openLibraryId: 21_277_329,
        bookFormats: ['ebook'],
      });
    });
  });

  it('shows a book’s cover, and what Hardcover says of it and its author in place of Open Library', async () => {
    fetchAskable.mockResolvedValue(
      aTitle({
        kind: 'book',
        id: '21277329',
        title: 'Project Hail Mary',
        subtitle: 'Andy Weir',
        overview: 'Open Library’s blurb.',
        posterUrl: 'https://covers.example/hail-mary.jpg',
        genres: ['sting operations'],
        cast: [],
        authors: ['Andy Weir'],
      }),
    );
    fetchBookDetails.mockResolvedValueOnce({
      source: 'hardcover',
      openLibraryId: null,
      overview: 'A lone astronaut wakes up.',
      subjects: ['Science Fiction'],
      firstPublished: null,
      pages: null,
      publishers: [],
      languages: [],
      editions: null,
      rating: { average: 4.5, count: 1200 },
      readers: null,
      author: {
        name: 'Andy Weir',
        bio: 'Andy writes.',
        photoUrl: null,
        born: null,
        died: null,
        workCount: null,
      },
      byAuthor: [],
      alike: [],
    });

    open('book:21277329');

    expect(await screen.findByText('A lone astronaut wakes up.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'About the author' })).toBeInTheDocument();
    expect(screen.getByText('Details from Hardcover')).toBeInTheDocument();
    expect(screen.getByText(/★ 4\.5/u)).toBeInTheDocument();
    expect(screen.getByText('Science Fiction')).toBeInTheDocument();
    expect(screen.queryByText('sting operations')).not.toBeInTheDocument();
    expect(
      document.querySelectorAll('img[src="https://covers.example/hail-mary.jpg"]').length,
    ).toBeGreaterThan(1);
    expect(fetchBookDetails).toHaveBeenCalledWith({
      title: 'Project Hail Mary',
      author: 'Andy Weir',
      isHeard: false,
    });
  });

  it('asks for a book as both an ebook and an audiobook, where that is chosen from Request', async () => {
    fetchAskable.mockResolvedValue(
      aTitle({ kind: 'book', id: '21277329', title: 'A Book', authors: [] }),
    );

    open('book:21277329');

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Request' })).toHaveAttribute(
        'aria-haspopup',
        'menu',
      );
    });
    await userEvent.click(screen.getByRole('button', { name: 'Request' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Ebook and audiobook' }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith({
        kind: 'book',
        openLibraryId: 21_277_329,
        bookFormats: ['ebook', 'audiobook'],
      });
    });
  });

  it('asks for an audiobook listed from Audible by its Audible id, naming who reads it', async () => {
    fetchAskable.mockResolvedValue(
      aTitle({
        kind: 'book',
        id: 'asin:B08G9PRS1K',
        title: 'Project Hail Mary',
        authors: ['Andy Weir'],
        narrators: ['Ray Porter'],
      }),
    );

    open('book:asin:B08G9PRS1K');

    expect(await screen.findByText('Ray Porter')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Request' })).not.toHaveAttribute('aria-haspopup');
    });
    await userEvent.click(screen.getByRole('button', { name: 'Request' }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith({
        kind: 'book',
        asin: 'B08G9PRS1K',
        bookFormats: ['audiobook'],
      });
    });
  });

  it('shows what a film is and who is in it, and asks for it', async () => {
    open();

    expect(await screen.findByRole('heading', { name: 'Dune' })).toBeInTheDocument();
    expect(screen.getByText('2021 · 2 h 35 min')).toBeInTheDocument();
    expect(screen.getByText('Science Fiction')).toBeInTheDocument();
    expect(screen.getAllByText('Zendaya')).not.toHaveLength(0);

    await userEvent.click(screen.getByRole('button', { name: 'Request' }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith({ kind: 'film', tmdbId: 438631 });
    });
    expect(fetchAskable).toHaveBeenCalledWith('film', '438631', expect.any(AbortSignal));
  });

  it('splits an artist’s releases by what each one is', async () => {
    fetchAskable.mockResolvedValue(
      aTitle({
        kind: 'artist',
        id: '83d91898-7763-47d7-b03b-b92132375c47',
        musicBrainzId: '83d91898-7763-47d7-b03b-b92132375c47',
        title: 'Pink Floyd',
        albums: [
          {
            id: '6ba7b810-9dad-11d1-80b4-00c04fd43001',
            title: 'Another Brick',
            type: 'single',
            firstReleased: '1979-11-23',
            coverUrl: null,
          },
          {
            id: '6ba7b810-9dad-11d1-80b4-00c04fd43002',
            title: 'The Wall',
            type: 'album',
            firstReleased: '1979-11-30',
            coverUrl: null,
          },
          {
            id: '6ba7b810-9dad-11d1-80b4-00c04fd43003',
            title: 'Pulse',
            type: 'live',
            firstReleased: '1995-05-29',
            coverUrl: null,
          },
        ],
      }),
    );

    open('artist:83d91898-7763-47d7-b03b-b92132375c47');

    const albums = await screen.findByRole('region', { name: 'Albums' });

    expect(within(albums).getByText('The Wall')).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'Singles' })).getByText('Another Brick'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'Live' })).getByText('Pulse'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'EPs' })).not.toBeInTheDocument();
  });

  it('plays the trailer of something not in the library yet', async () => {
    fetchAskable.mockResolvedValue(aTitle({ trailerKey: 'abc123' }));

    open();

    await userEvent.click(await screen.findByRole('button', { name: 'Watch the trailer' }));

    const playing = await screen.findByRole('dialog', { name: 'Dune trailer' });

    expect(within(playing).getByTitle('Dune trailer')).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/abc123?rel=0&modestbranding=1',
    );
  });

  it('offers no trailer where the catalogue knows of none', async () => {
    open();

    expect(await screen.findByRole('heading', { name: 'Dune' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Watch the trailer' })).not.toBeInTheDocument();
  });

  it('asks which quality to look for, once there is more than one to choose between', async () => {
    fetchProfilesOnOffer.mockResolvedValue({
      choices: [aQuality('uhd', '4K'), aQuality('hd', '1080p')],
      forcedId: null,
    });

    open();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Request' })).toHaveAttribute(
        'aria-haspopup',
        'menu',
      );
    });
    await userEvent.click(screen.getByRole('button', { name: 'Request' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: '1080p' }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith({
        kind: 'film',
        tmdbId: 438631,
        profileId: 'hd',
      });
    });
  });

  it('never asks which quality to request music at, leaving it to the server', async () => {
    fetchProfilesOnOffer.mockResolvedValue({
      choices: [
        { id: 'lossless', name: 'Lossless', kind: 'music' },
        { id: 'small', name: 'MP3 320', kind: 'music' },
      ],
      forcedId: null,
    });
    fetchAskable.mockResolvedValue(
      aTitle({
        kind: 'album',
        id: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
        title: 'The Wall',
        subtitle: 'Pink Floyd',
      }),
    );

    open('album:6ba7b810-9dad-11d1-80b4-00c04fd430c8');

    const request = await screen.findByRole('button', { name: 'Request' });

    expect(request).not.toHaveAttribute('aria-haspopup');

    await userEvent.click(request);

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith({
        kind: 'album',
        musicBrainzId: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
      });
    });
    expect(fetchProfilesOnOffer).not.toHaveBeenCalledWith('album', expect.anything());
  });

  it('does not ask where there is only one quality to ask at', async () => {
    fetchProfilesOnOffer.mockResolvedValue({ choices: [aQuality('hd', '1080p')], forcedId: null });

    open();

    await userEvent.click(await screen.findByRole('button', { name: 'Request' }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith({ kind: 'film', tmdbId: 438631 });
    });
  });

  it('does not ask where the server asks at one quality and no other', async () => {
    fetchProfilesOnOffer.mockResolvedValue({
      choices: [aQuality('hd', '1080p'), aQuality('uhd', '4K')],
      forcedId: 'hd',
    });

    open();

    await userEvent.click(await screen.findByRole('button', { name: 'Request' }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith({ kind: 'film', tmdbId: 438631 });
    });
  });

  it('asks for nothing when the qualities are put away unchosen', async () => {
    fetchProfilesOnOffer.mockResolvedValue({
      choices: [aQuality('uhd', '4K'), aQuality('hd', '1080p')],
      forcedId: null,
    });

    open();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Request' })).toHaveAttribute(
        'aria-haspopup',
        'menu',
      );
    });
    await userEvent.click(screen.getByRole('button', { name: 'Request' }));

    expect(await screen.findByRole('menuitem', { name: '4K' })).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');

    await waitFor(() => {
      expect(screen.queryByRole('menuitem', { name: '4K' })).not.toBeInTheDocument();
    });
    expect(askForMedia).not.toHaveBeenCalled();
  });

  it('asks for the seasons of a series chosen', async () => {
    fetchAskable.mockResolvedValue(aTitle({ kind: 'series', id: '95396', title: 'Severance' }));

    open('series:95396');

    await userEvent.click(await screen.findByRole('switch', { name: 'Every season' }));

    expect(screen.getByRole('button', { name: 'Request' })).toBeDisabled();

    await userEvent.click(screen.getByRole('switch', { name: 'Season 2' }));
    await userEvent.click(screen.getByRole('button', { name: 'Request' }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith({
        kind: 'series',
        tmdbId: 95396,
        seasons: [2],
        followsNewSeasons: true,
      });
    });
  });

  it('asks for a series without new seasons where they are not wanted', async () => {
    fetchAskable.mockResolvedValue(aTitle({ kind: 'series', id: '95396', title: 'Severance' }));

    open('series:95396');

    await userEvent.click(
      await screen.findByRole('switch', { name: 'Get new seasons as they come' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Request' }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith({
        kind: 'series',
        tmdbId: 95396,
        seasons: null,
        followsNewSeasons: false,
      });
    });
  });

  it('adds seasons to a series already asked for', async () => {
    const request = aMediaRequest({
      id: '6ba7b810-9dad-11d1-80b4-00c04fd43011',
      kind: 'series',
      tmdbId: 95396,
      seasons: [1],
      items: [aRequestItem({ season: 1, episode: 1 })],
    });

    requested.requests = [request];
    fetchAskable.mockResolvedValue(
      aTitle({
        kind: 'series',
        id: '95396',
        title: 'Severance',
        standing: {
          status: 'requested',
          mediaId: null,
          requestId: request.id,
          requestState: 'waiting',
        },
      }),
    );

    open('series:95396');

    const first = await screen.findByRole('switch', { name: 'Season 1' });

    await waitFor(() => {
      expect(first).toHaveAttribute('aria-disabled', 'true');
    });
    expect(screen.getByRole('button', { name: 'Add seasons' })).toBeDisabled();

    await userEvent.click(screen.getByRole('switch', { name: 'Season 2' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add seasons' }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith({
        kind: 'series',
        tmdbId: 95396,
        seasons: [2],
        followsNewSeasons: false,
      });
    });
  });

  it('names who asked for somebody else’s request, and wants it too', async () => {
    const requestId = '6ba7b810-9dad-11d1-80b4-00c04fd43012';

    fetchAskable.mockResolvedValue(
      aTitle({
        standing: {
          status: 'requested',
          mediaId: null,
          requestId,
          requestState: 'wanted',
          askedBy: [
            { id: 'p', name: 'Priya' },
            { id: 's', name: 'Sam' },
          ],
        },
      }),
    );

    open();

    expect(await screen.findByText('Requested by Priya and Sam')).toBeInTheDocument();

    await userEvent.click(await screen.findByRole('button', { name: 'I want this too' }));

    expect(joinMediaRequest).toHaveBeenCalledWith(requestId);
    expect(askForMedia).not.toHaveBeenCalled();
  });

  it('says so where wanting it too fails', async () => {
    joinMediaRequest.mockRejectedValue(new Error('not a request'));
    fetchAskable.mockResolvedValue(
      aTitle({
        standing: {
          status: 'requested',
          mediaId: null,
          requestId: '6ba7b810-9dad-11d1-80b4-00c04fd43012',
          requestState: 'wanted',
          askedBy: [{ id: 'p', name: 'Priya' }],
        },
      }),
    );

    open();

    await userEvent.click(await screen.findByRole('button', { name: 'I want this too' }));

    expect(await screen.findByText('Couldn’t request that.')).toBeInTheDocument();
  });

  it('says who else wants your own request, and offers nothing more to join', async () => {
    const request = aMediaRequest({
      id: '6ba7b810-9dad-11d1-80b4-00c04fd43013',
      requestedBy: { id: 'p', name: 'Priya' },
      alsoAskedBy: [{ id: 'me', name: 'Me' }],
      state: 'wanted',
    });

    requested.requests = [request];
    fetchAskable.mockResolvedValue(
      aTitle({
        standing: {
          status: 'requested',
          mediaId: null,
          requestId: request.id,
          requestState: 'wanted',
          askedBy: [
            { id: 'p', name: 'Priya' },
            { id: 'me', name: 'Me' },
          ],
        },
      }),
    );

    open();

    expect(await screen.findByText('Priya wants it too')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'I want this too' })).toBeNull();

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel request' }));

    expect(
      await screen.findByText('Priya still wants it, so it stays requested for them.'),
    ).toBeInTheDocument();
  });

  it('watches an artist for the kinds of release chosen, or asks for one album', async () => {
    fetchAskable.mockResolvedValue(
      aTitle({
        kind: 'artist',
        id: '83d91898-7763-47d7-b03b-b92132375c47',
        musicBrainzId: '83d91898-7763-47d7-b03b-b92132375c47',
        title: 'Pink Floyd',
        cast: [],
        albums: [
          {
            id: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
            title: 'The Wall',
            type: 'album',
            firstReleased: '1979-11-30',
            coverUrl: null,
          },
        ],
      }),
    );

    open('artist:deezer-2');

    await userEvent.click(await screen.findByRole('combobox', { name: 'Releases' }));
    await userEvent
      .setup({ pointerEventsCheck: 0 })
      .click(await screen.findByRole('option', { name: 'Live' }));
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Request this artist' }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith({
        kind: 'artist',
        musicBrainzId: '83d91898-7763-47d7-b03b-b92132375c47',
        releaseTypes: ['album', 'mixtape', 'ep', 'live'],
      });
    });

    await userEvent.click(
      within(screen.getByRole('region', { name: 'Albums' })).getByRole('button', {
        name: 'Request',
      }),
    );

    await waitFor(() => {
      expect(askForMedia).toHaveBeenLastCalledWith({
        kind: 'album',
        musicBrainzId: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
      });
    });
    expect(await screen.findByText('Requested')).toBeInTheDocument();
  });

  it('asks for more of a show already in the library, where the address says so', async () => {
    const handlers = { onClose: vi.fn(), onOpen: vi.fn(), onPlay: vi.fn() };

    fetchAskable.mockResolvedValue(
      aTitle({
        kind: 'series',
        id: '95396',
        title: 'Severance',
        standing: { status: 'library', mediaId: 'show-1', requestId: null, requestState: null },
      }),
    );

    renderInAnAddress(<AskableDialog asking="series:95396:more" {...handlers} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Request' }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith(
        expect.objectContaining({ kind: 'series', tmdbId: 95396 }),
      );
    });
    expect(handlers.onOpen).not.toHaveBeenCalled();
  });

  it('asks for the one season the address names of a show already in the library', async () => {
    fetchAskable.mockResolvedValue(
      aTitle({
        kind: 'series',
        id: '95396',
        title: 'Severance',
        standing: { status: 'library', mediaId: 'show-1', requestId: null, requestState: null },
      }),
    );

    renderInAnAddress(
      <AskableDialog
        asking="series:95396:more:2"
        onClose={vi.fn()}
        onOpen={vi.fn()}
        onPlay={vi.fn()}
      />,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Request' }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith(
        expect.objectContaining({ kind: 'series', tmdbId: 95396, seasons: [2] }),
      );
    });
  });

  it('opens what is in the library already in its own dialog, without showing this one', async () => {
    fetchAskable.mockResolvedValue(
      aTitle({
        standing: { status: 'library', mediaId: 'm1', requestId: null, requestState: null },
      }),
    );

    const { onOpen } = open();

    await waitFor(() => {
      expect(onOpen).toHaveBeenCalledWith('film', 'm1');
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Open' })).not.toBeInTheDocument();
  });

  it('opens straight away and says it is fetching, rather than waiting on the catalogue', async () => {
    fetchAskable.mockReturnValue(new Promise(() => undefined));

    open('artist:deezer-2');

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Fetching its details…' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
  });

  it('shows each of an artist’s records with its cover', async () => {
    fetchAskable.mockResolvedValue(
      aTitle({
        kind: 'artist',
        id: '83d91898-7763-47d7-b03b-b92132375c47',
        musicBrainzId: '83d91898-7763-47d7-b03b-b92132375c47',
        title: 'Pink Floyd',
        cast: [],
        albums: [
          {
            id: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
            title: 'The Wall',
            type: 'album',
            firstReleased: '1979-11-30',
            coverUrl: '/api/music/catalogue/covers/6ba7b810-9dad-11d1-80b4-00c04fd430c8',
          },
        ],
      }),
    );

    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(new Uint8Array([1]), { status: 200 }))),
    );
    open('artist:deezer-2');

    const albums = await screen.findByRole('region', { name: 'Albums' });

    expect(await within(albums).findByRole('img')).toHaveAttribute(
      'src',
      '/api/music/catalogue/covers/6ba7b810-9dad-11d1-80b4-00c04fd430c8',
    );
    vi.unstubAllGlobals();
  });

  it('says why something could not be asked for', async () => {
    askForMedia.mockResolvedValue({
      value: null,
      refusal: { message: 'There’s no films library to put it in.' },
    });

    open();

    await userEvent.click(await screen.findByRole('button', { name: 'Request' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'There’s no films library to put it in.',
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AskableDialog.displayName).toBe('AskableDialog');
  });

  it('opens a title a linked server has on its own page at once, as if it were here', async () => {
    fetchAskable.mockResolvedValue(
      aTitle({
        standing: { ...ASKABLE, status: 'linked', mediaId: 'theirs', fromServer: 'Films' },
      }),
    );
    const { onOpen } = open();

    await waitFor(() => {
      expect(onOpen).toHaveBeenCalledWith('film', 'theirs');
    });
  });

  it('asks here for the format chosen of a book a linked server holds', async () => {
    fetchAskable.mockResolvedValue(
      aTitle({
        kind: 'book',
        id: '21277329',
        title: 'A Book',
        authors: [],
        standing: { ...ASKABLE, status: 'linked', mediaId: null, fromServer: 'Films' },
      }),
    );
    open('book:21277329');

    const user = userEvent.setup({ pointerEventsCheck: 0 });

    await user.click(await screen.findByRole('button', { name: 'Request here' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Audiobook' }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith({
        kind: 'book',
        openLibraryId: 21_277_329,
        bookFormats: ['audiobook'],
      });
    });
  });

  it('asks a linked server that takes requests for a film', async () => {
    fetchLinkedServerFaces.mockResolvedValue([
      aLinkedServerFace({ takesRequests: true }),
      aLinkedServerFace({
        id: '00000000-0000-4000-8000-000000000002',
        name: 'Away',
        takesRequests: true,
        isReachable: false,
      }),
    ]);
    open();

    await userEvent.click(await screen.findByRole('button', { name: 'Ask Films' }));

    await waitFor(() => {
      expect(askLinkedServer).toHaveBeenCalledWith(
        aLinkedServerFace().id,
        expect.objectContaining({ kind: 'film', tmdbId: 438631 }),
      );
    });
    expect(screen.queryByRole('button', { name: 'Ask Away' })).toBeNull();
  });

  describe('a film that plays straight from a source', () => {
    it('makes Play the main button, with Sources and Request beside it', async () => {
      mayStream.mockReturnValue(true);
      open();

      expect(await screen.findByRole('button', { name: 'Play' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Sources' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Request' })).toBeInTheDocument();
    });

    it('plays the best stream and hands its title on to be played', async () => {
      mayStream.mockReturnValue(true);

      const { onPlay } = open();

      await userEvent.click(await screen.findByRole('button', { name: 'Play' }));

      await waitFor(() => {
        expect(onPlay).toHaveBeenCalledWith('streamed-1');
      });
      expect(playStream).toHaveBeenCalledWith('best');
    });

    it('asks no source anything until somebody asks to play', async () => {
      mayStream.mockReturnValue(true);
      open();

      await screen.findByRole('button', { name: 'Play' });

      expect(fetchStreamOffers).not.toHaveBeenCalled();
    });

    it('offers no Play to somebody who may not play from sources', async () => {
      open();

      expect(await screen.findByRole('button', { name: 'Request' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Play' })).not.toBeInTheDocument();
    });
  });
});
