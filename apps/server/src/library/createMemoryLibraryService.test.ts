import { describe, expect, it } from 'vitest';
import { createMemoryLibraryService } from './createMemoryLibraryService';
import type { MediaDetail } from '@ValenceContracts/schemas/Library';
import { asTheServer } from '@ValenceServer/visibility/asTheServer';

const LIBRARY_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

const film = (overrides: Partial<MediaDetail> = {}): MediaDetail => ({
  id: 'film-1',
  libraryId: LIBRARY_ID,
  title: 'Arrival',
  year: 2016,
  container: 'mkv',
  durationSeconds: 7200,
  videoCodec: 'hevc',
  videoRange: 'SDR',
  videoBitDepth: 8,
  canCopySegments: true,
  videoIsInterlaced: false,
  width: 1920,
  height: 1080,
  bitrateKbps: 12000,
  audioStreams: [],
  subtitleStreams: [],
  addedAt: '2026-08-10T00:00:00.000Z',
  metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false },
  ...overrides,
});

const everything = { limit: 50, offset: 0 } as const;

const theLibrary = {
  id: LIBRARY_ID,
  name: 'Films',
  kind: 'movies',
  path: '/media/films',
  itemCount: 0,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: 'ask' as const,
  coverShape: 'square' as const,
} as const;

describe('what a library offers to filter by', () => {
  it('gathers the genres held across every item, in order and without repeats', async () => {
    const service = createMemoryLibraryService({
      libraries: [],
      media: [
        film({
          id: 'a',
          metadata: {
            hasPoster: false,
            hasBackdrop: false,
            hasLogo: false,
            genres: ['Sci-Fi', 'Drama'],
          },
        }),
        film({
          id: 'b',
          metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false, genres: ['Drama'] },
        }),
      ],
    });

    await expect(service.listFacets(asTheServer)).resolves.toMatchObject({
      genres: ['Drama', 'Sci-Fi'],
    });
  });

  it('counts an item with no year as no decade, rather than as the nineteen-seventies', async () => {
    const service = createMemoryLibraryService({
      libraries: [],
      media: [film({ id: 'a', year: 2016 }), film({ id: 'b', year: null })],
    });

    await expect(service.listFacets(asTheServer)).resolves.toMatchObject({ decades: [2010] });
  });
});

describe('ordering a listing', () => {
  const starred = (stars: Record<string, number>) =>
    createMemoryLibraryService({
      libraries: [theLibrary],
      media: [
        film({ id: 'a', title: 'Arrival' }),
        film({ id: 'b', title: 'Blade Runner' }),
        film({ id: 'c', title: 'Contact' }),
      ],
      starsFor: (mediaId) => stars[mediaId] ?? null,
    });

  it('puts what this viewer rated highest first', async () => {
    const found = await starred({ a: 3, b: 5, c: 1 }).listItems(asTheServer, LIBRARY_ID, {
      ...everything,
      order: 'yourRating',
    });

    expect(found?.items.map((one) => one.id)).toEqual(['b', 'a', 'c']);
  });

  it('falls back to the title where two are rated the same', async () => {
    const found = await starred({ a: 5, b: 5, c: 5 }).listItems(asTheServer, LIBRARY_ID, {
      ...everything,
      order: 'yourRating',
    });

    expect(found?.items.map((one) => one.id)).toEqual(['a', 'b', 'c']);
  });

  it('treats an unrated item as nought rather than dropping it', async () => {
    const found = await starred({ b: 4 }).listItems(asTheServer, LIBRARY_ID, {
      ...everything,
      order: 'yourRating',
    });

    expect(found?.items.map((one) => one.id)).toEqual(['b', 'a', 'c']);
  });

  it('puts the most recently added first when asked for newest', async () => {
    const service = createMemoryLibraryService({
      libraries: [theLibrary],
      media: [
        film({ id: 'old', title: 'Arrival', addedAt: '2026-01-01T00:00:00.000Z' }),
        film({ id: 'new', title: 'Blade Runner', addedAt: '2026-08-01T00:00:00.000Z' }),
      ],
    });

    const found = await service.listItems(asTheServer, LIBRARY_ID, {
      ...everything,
      order: 'newest',
    });

    expect(found?.items.map((one) => one.id)).toEqual(['new', 'old']);
  });

  it('stands each programme once by its newest episode where asked, counting programmes', async () => {
    const episode = (id: string, number: number, addedAt: string) =>
      film({
        id,
        title: id,
        addedAt,
        metadata: {
          hasPoster: false,
          hasBackdrop: false,
          hasLogo: false,
          seriesTitle: 'Show',
          seasonNumber: 1,
          episodeNumber: number,
        },
      });
    const service = createMemoryLibraryService({
      libraries: [theLibrary],
      media: [
        episode('first', 1, '2026-08-02T00:00:00.000Z'),
        episode('second', 2, '2026-08-03T00:00:00.000Z'),
        film({ id: 'film', addedAt: '2026-08-01T00:00:00.000Z' }),
      ],
    });

    const found = await service.listItems(asTheServer, LIBRARY_ID, {
      ...everything,
      order: 'newest',
      showsOnce: true,
    });

    expect(found?.items.map((one) => one.id)).toEqual(['second', 'film']);
    expect(found?.total).toBe(2);
  });
});

describe('a film held as more than one version', () => {
  it('lists the film once, leaving its other versions to its own page', async () => {
    const service = createMemoryLibraryService({
      libraries: [theLibrary],
      media: [
        film({ id: 'main' }),
        film({ id: 'cut', parentId: 'main', versionLabel: 'Extended Cut' }),
      ],
    });

    const found = await service.listItems(asTheServer, LIBRARY_ID, everything);

    expect(found?.items.map((one) => one.id)).toEqual(['main']);
  });
});

describe('reaching a programme and its episodes', () => {
  it('answers with nothing where no series is held at all', async () => {
    const service = createMemoryLibraryService({ libraries: [], media: [] });

    await expect(service.getSeries('nothing')).resolves.toBeNull();
  });

  it('finds a series that is held', async () => {
    const service = createMemoryLibraryService({
      libraries: [],
      media: [],
      series: [{ id: 'severance', title: 'Severance' }],
    });

    await expect(service.getSeries('severance')).resolves.toEqual({
      id: 'severance',
      title: 'Severance',
    });
  });

  it('answers with nothing when asked which series an item nobody holds belongs to', async () => {
    const service = createMemoryLibraryService({ libraries: [], media: [] });

    await expect(service.seriesOf('missing')).resolves.toBeNull();
  });
});

describe('what a share reaches', () => {
  const service = createMemoryLibraryService({
    libraries: [],
    media: [film({ id: 'a' }), film({ id: 'b' })],
  });

  it('reaches exactly the item a link names', async () => {
    const reached = await service.itemsForShare({ kind: 'item', mediaId: 'a', seriesId: null });

    expect(reached.map((one) => one.id)).toEqual(['a']);
  });

  it('reaches nothing where a link names no item at all', async () => {
    const reached = await service.itemsForShare({ kind: 'item', mediaId: null, seriesId: null });

    expect(reached).toEqual([]);
  });

  it('reaches nothing where a series link names no series', async () => {
    const reached = await service.itemsForShare({ kind: 'series', mediaId: null, seriesId: null });

    expect(reached).toEqual([]);
  });
});

describe('finding what somebody appeared in', () => {
  it('finds nothing in items whose cast is not known', async () => {
    const service = createMemoryLibraryService({ libraries: [], media: [film()] });

    await expect(service.findByPerson(asTheServer, 1)).resolves.toEqual([]);
  });

  it('answers with nothing about a person nobody holds', async () => {
    const service = createMemoryLibraryService({ libraries: [], media: [] });

    await expect(service.readPerson(1)).resolves.toBeNull();
  });
});

describe("a programme's own extras", () => {
  const shows = {
    id: LIBRARY_ID,
    name: 'Programmes',
    kind: 'shows',
    path: '/media/tv',
    itemCount: 0,
    lastScannedAt: null,
    defaultAudioLanguage: null,
    filesAtOnce: null,
    takesRequests: true,
    requestProfileId: null,
    requestPath: null,
    keepsShowsTogether: true,
    higherProfileAsks: 'ask' as const,
    coverShape: 'square' as const,
  } as const;

  const service = createMemoryLibraryService({
    libraries: [shows],
    media: [
      film({
        id: 'episode-1',
        title: 'Good News',
        metadata: {
          hasPoster: false,
          hasBackdrop: false,
          hasLogo: false,
          seriesTitle: 'Severance',
          seasonNumber: 1,
          episodeNumber: 1,
        },
      }),
      film({
        id: 'show-trailer',
        title: 'Severance (Trailer)',
        extraKind: 'trailer',
        metadata: {
          hasPoster: false,
          hasBackdrop: false,
          hasLogo: false,
          seriesTitle: 'Severance',
        },
      }),
    ],
  });

  it('comes back with the programme rather than among its episodes', async () => {
    const detail = await service.getShow(asTheServer, LIBRARY_ID, 'severance');

    expect((detail?.extras ?? []).map((one) => one.id)).toEqual(['show-trailer']);
    expect(
      (detail?.seasons ?? []).flatMap((season) => season.episodes).map((one) => one.id),
    ).toEqual(['episode-1']);
  });
});

describe('asking a library that is not held to do something', () => {
  const empty = createMemoryLibraryService({ libraries: [], media: [] });

  it('starts no job to fetch logos', async () => {
    await expect(empty.fetchLogos(LIBRARY_ID)).resolves.toBeNull();
  });

  it('starts no job to make thumbnails again', async () => {
    await expect(empty.regenerateTrickplay(LIBRARY_ID)).resolves.toBeNull();
  });

  it('starts no job to look for intros', async () => {
    await expect(empty.detectSegments(LIBRARY_ID)).resolves.toBeNull();
  });

  it('starts no job to make previews again', async () => {
    await expect(empty.regeneratePreviews(LIBRARY_ID)).resolves.toBeNull();
  });

  it('remakes no previews for a library it does not hold', async () => {
    await expect(empty.remakePreviews(LIBRARY_ID)).resolves.toBeNull();
  });

  it('builds no programme from a library it does not hold', async () => {
    await expect(empty.getShow(asTheServer, LIBRARY_ID, 'severance')).resolves.toBeNull();
  });

  it('points at no artwork for an item it does not hold', async () => {
    await expect(empty.readArtworkUrl('nothing', 'poster')).resolves.toBeNull();
  });

  it('has nowhere to cut a preview from for an item it does not hold', async () => {
    await expect(
      empty.setPreviewMoment('nothing', { atSeconds: 90, durationSeconds: null }, null),
    ).resolves.toEqual({ kind: 'absent' });
    await expect(empty.clearPreviewMoment('nothing')).resolves.toBeNull();
  });
});

describe('choosing where a preview is cut from', () => {
  it('refuses a moment past the end of the file, saying how long it runs', async () => {
    const service = createMemoryLibraryService({
      libraries: [theLibrary],
      media: [film({ durationSeconds: 7200 })],
    });

    await expect(
      service.setPreviewMoment('film-1', { atSeconds: 7200, durationSeconds: null }, null),
    ).resolves.toEqual({ kind: 'beyondTheEnd', durationSeconds: 7200 });
  });

  it('keeps the moment and shows it on the item', async () => {
    const service = createMemoryLibraryService({ libraries: [theLibrary], media: [film()] });

    await expect(
      service.setPreviewMoment('film-1', { atSeconds: 90, durationSeconds: 12 }, null),
    ).resolves.toEqual({ kind: 'set', moment: { atSeconds: 90, durationSeconds: 12 } });
    await expect(service.getMedia('film-1')).resolves.toMatchObject({
      previewMoment: { atSeconds: 90, durationSeconds: 12 },
    });
  });

  it('forgets the moment once, and says so only the first time', async () => {
    const service = createMemoryLibraryService({ libraries: [theLibrary], media: [film()] });

    await service.setPreviewMoment('film-1', { atSeconds: 90, durationSeconds: null }, null);

    await expect(service.clearPreviewMoment('film-1')).resolves.toEqual({ cleared: true });
    await expect(service.clearPreviewMoment('film-1')).resolves.toEqual({ cleared: false });
    await expect(service.getMedia('film-1')).resolves.toMatchObject({ previewMoment: null });
  });
});

describe('deleting a library', () => {
  const films = {
    id: LIBRARY_ID,
    name: 'Films',
    kind: 'movies' as const,
    path: '/media/films',
    itemCount: 0,
    lastScannedAt: null,
    defaultAudioLanguage: null,
    filesAtOnce: null,
    takesRequests: true,
    requestProfileId: null,
    requestPath: null,
    keepsShowsTogether: true,
    higherProfileAsks: 'ask' as const,
    coverShape: 'square' as const,
  };

  it('forgets the library and everything in it', async () => {
    const service = createMemoryLibraryService({ libraries: [films], media: [film()] });

    await expect(service.remove(LIBRARY_ID)).resolves.toBe(true);
    await expect(service.list(asTheServer)).resolves.toEqual([]);
    expect(service.state.media).toEqual([]);
  });

  it('says so when there is no such library', async () => {
    await expect(createMemoryLibraryService().remove(LIBRARY_ID)).resolves.toBe(false);
  });
});

describe('searching a library', () => {
  it('looks in descriptions only where nothing is called what was typed', async () => {
    const service = createMemoryLibraryService({
      libraries: [theLibrary],
      media: [
        film({
          id: 'night',
          title: 'Big Night',
          metadata: {
            hasPoster: false,
            hasBackdrop: false,
            hasLogo: false,
            overview: 'A drifter called Reacher comes to town.',
          },
        }),
        film({ id: 'reacher', title: 'Reacher' }),
      ],
    });
    const titles = async (search: string) =>
      (await service.listItems(asTheServer, LIBRARY_ID, { ...everything, search }))?.items.map(
        (item) => item.title,
      );

    await expect(titles('reacher')).resolves.toEqual(['Reacher']);
    await expect(titles('drifter')).resolves.toEqual(['Big Night']);
    await expect(titles('drift')).resolves.toEqual([]);
  });

  it('puts the titles that answer a search best first, rather than in alphabetical order', async () => {
    const service = createMemoryLibraryService({
      libraries: [theLibrary],
      media: [
        film({ id: 'story', title: 'A Reacher Story' }),
        film({
          id: 'night',
          title: 'Big Night',
          metadata: {
            hasPoster: false,
            hasBackdrop: false,
            hasLogo: false,
            overview: 'A drifter called Reacher comes to town.',
          },
        }),
        film({ id: 'returns', title: 'Reacher Returns' }),
        film({ id: 'reacher', title: 'Reacher' }),
      ],
    });

    const found = await service.listItems(asTheServer, LIBRARY_ID, {
      ...everything,
      search: 'reacher',
    });

    expect(found?.items.map((item) => item.title)).toEqual([
      'Reacher',
      'Reacher Returns',
      'A Reacher Story',
    ]);
  });

  it('forgives a slip of the keyboard only where nothing answers what was typed', async () => {
    const service = createMemoryLibraryService({
      libraries: [theLibrary],
      media: [
        film({ id: 'meant', title: 'The Lantern-Keeper' }),
        film({ id: 'other', title: 'Another Night' }),
      ],
    });
    const search = async (words: string) =>
      (
        await service.listItems(asTheServer, LIBRARY_ID, { ...everything, search: words })
      )?.items.map((item) => item.title);

    await expect(search('lantren keper')).resolves.toEqual(['The Lantern-Keeper']);
    await expect(search('wantern')).resolves.toEqual([]);
  });
});

describe('reading every library at once', () => {
  const OTHER_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3302';

  const twoLibraries = () =>
    createMemoryLibraryService({
      libraries: [theLibrary, { ...theLibrary, id: OTHER_ID, name: 'More films' }],
      media: [
        film({
          id: 'a',
          title: 'Arrival',
          metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false, rating: 7.9 },
        }),
        film({
          id: 'b',
          title: 'Blade Runner',
          metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false, rating: null },
        }),
        film({
          id: 'c',
          title: 'Contact',
          libraryId: OTHER_ID,
          metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false, rating: 7.4 },
        }),
        film({
          id: 'd',
          title: 'Dune',
          libraryId: OTHER_ID,
          metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false, rating: 8 },
        }),
      ],
    });

  it('answers from every library asked for, the best rated first and the unrated last', async () => {
    const found = await twoLibraries().listItemsAcross(asTheServer, [LIBRARY_ID, OTHER_ID], {
      ...everything,
      order: 'rated',
    });

    expect(found.items.map((one) => one.id)).toEqual(['d', 'a', 'c', 'b']);
    expect(found.total).toBe(4);
  });

  it('reads only the libraries asked for, a page at a time', async () => {
    const found = await twoLibraries().listItemsAcross(asTheServer, [OTHER_ID], {
      order: 'title',
      limit: 1,
      offset: 1,
    });

    expect(found.items.map((one) => one.id)).toEqual(['d']);
    expect(found.total).toBe(2);
  });

  it('carries each item’s story only where it is asked for', async () => {
    const library = createMemoryLibraryService({
      libraries: [theLibrary],
      media: [
        film({
          id: 'a',
          title: 'Arrival',
          metadata: {
            hasPoster: false,
            hasBackdrop: false,
            hasLogo: false,
            overview: 'Shells land.',
            tagline: 'Why are they here?',
            certification: '12A',
          },
        }),
      ],
    });
    const asked = { order: 'title', limit: 10, offset: 0 } as const;

    const plain = await library.listItemsAcross(asTheServer, [LIBRARY_ID], asked);
    const detailed = await library.listItems(asTheServer, LIBRARY_ID, {
      ...asked,
      withDetails: true,
    });
    const detailedAcross = await library.listItemsAcross(asTheServer, [LIBRARY_ID], {
      ...asked,
      withDetails: true,
    });

    expect(plain.items[0]).not.toHaveProperty('overview');
    expect(detailed?.items[0]).toMatchObject({ overview: 'Shells land.', certification: '12A' });
    expect(detailedAcross.items[0]).toMatchObject({ tagline: 'Why are they here?' });
  });
});
