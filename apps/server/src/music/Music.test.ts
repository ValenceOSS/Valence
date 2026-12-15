import { aShownRequest } from '@ValenceServer/testing/aShownRequest';
import type { MusicPreferences } from '@ValenceContracts/schemas/MusicPreferences';
import type { MusicPreferenceStore } from '@ValenceServer/music/preferences/MusicPreferenceStore';
import sharp from 'sharp';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { OpenAPIHono } from '@hono/zod-openapi';
import { ArtistTopSongsSchema } from '@ValenceContracts/schemas/ArtistTopSongs';
import { MusicMixSchema } from '@ValenceContracts/schemas/MusicMix';
import { createApp } from '@ValenceServer/App';
import { asTheServer } from '@ValenceServer/visibility/asTheServer';
import { registerMusicRoutes } from './registerMusicRoutes';
import { signUpForTest } from '@ValenceServer/auth/signUpForTest';
import { createMemoryAuth } from '@ValenceServer/auth/createMemoryAuth';
import { createMemoryLibraryService } from '@ValenceServer/library/createMemoryLibraryService';
import { createMemoryPlaybackService } from '@ValenceServer/playback/createMemoryPlaybackService';
import { createMemoryPermissionService } from '@ValenceServer/auth/createMemoryPermissionService';
import { createMemoryProfileService } from '@ValenceServer/profiles/createMemoryProfileService';
import { createMemorySegmentService } from '@ValenceServer/segments/createMemorySegmentService';
import { createMemorySubtitleService } from '@ValenceServer/subtitles/createMemorySubtitleService';
import { createMemoryWatchProgressService } from '@ValenceServer/progress/createMemoryWatchProgressService';
import { createMemoryFavouriteService } from '@ValenceServer/favourites/createMemoryFavouriteService';
import { createMemoryRatingService } from '@ValenceServer/ratings/createMemoryRatingService';
import type { MusicAlbum, MusicTrack } from '@ValenceContracts/schemas/Music';
import type { PlaylistSummary } from '@ValenceContracts/schemas/Playlist';
import type { MusicService } from './MusicService';
import type { MusicServices } from './MusicServices';
import type { PlaylistService } from '@ValenceServer/playlists/PlaylistService';
import type { Mix } from './mixes/Mix';
import type { CataloguePictures } from '@ValenceServer/music/web/createCataloguePictures';

const BASE = 'http://localhost:8420';

const ALBUM_ID = '00000000-0000-4000-8000-00000000a1b1';
const TRACK_ID = '00000000-0000-4000-8000-00000000c0c0';
const ARTIST_ID = '00000000-0000-4000-8000-00000000a7a7';
const LIBRARY_ID = '00000000-0000-4000-8000-00000000f1f1';
const PLAYLIST_ID = '00000000-0000-4000-8000-00000000d0d0';

const ALBUM: MusicAlbum = {
  id: ALBUM_ID,
  libraryId: LIBRARY_ID,
  title: 'Even In Arcadia',
  artist: { id: ARTIST_ID, name: 'Sleep Token', pictureUrl: null },
  year: 2025,
  genres: ['Rock'],
  hasArtwork: true,
  isCompilation: false,
  trackCount: 10,
  durationSeconds: 3000,
  sizeBytes: 0,
  isExplicit: false,
  addedAt: '2026-09-18T00:00:00.000Z',
};

const TRACK: MusicTrack = {
  id: TRACK_ID,
  libraryId: LIBRARY_ID,
  title: 'Caramel',
  artists: [{ id: ARTIST_ID, name: 'Sleep Token', pictureUrl: null }],
  album: { id: ALBUM_ID, title: 'Even In Arcadia', hasArtwork: true, releaseGroupId: null },
  discNumber: null,
  trackNumber: 5,
  durationSeconds: 300,
  codec: 'flac',
  isLossless: true,
  isExplicit: false,
  bitDepth: 24,
  sampleRate: 44_100,
  bitrateKbps: 1492,
  hasLyrics: true,
  videoKey: null,
  isFavourite: false,
  loudness: null,
};

const PLAYLIST: PlaylistSummary = {
  id: PLAYLIST_ID,
  name: 'Sunday morning',
  description: null,
  isShared: false,
  isOrdered: false,
  isMine: true,
  owner: { profileId: '00000000-0000-4000-8000-000000000001', name: 'Dan', colour: '#3a8ee8' },
  entryCount: 0,
  lostCount: 0,
  missingCount: 0,
  durationSeconds: 0,
  artworkAlbumIds: [],
  hasOwnArtwork: false,
  catalogueUrl: null,
  isPreview: false,
  isSmart: false,
  rules: null,
  updatedAt: '2026-09-18T00:00:00.000Z',
};

const MIX: Mix = {
  id: 'decade-2020',
  kind: 'decade',
  title: '2020s Mix',
  detail: 'Music from the 2020s',
  trackIds: [TRACK_ID],
  coverAlbumIds: [ALBUM_ID],
  faces: [],
};

const fakeMusic = () => {
  const library: MusicService = {
    listAlbums: vi.fn(() => Promise.resolve([ALBUM])),
    listArtists: vi.fn(() => Promise.resolve([])),
    readAlbum: vi.fn((_viewer, albumId: string) =>
      Promise.resolve(albumId === ALBUM_ID ? { album: ALBUM, tracks: [TRACK] } : null),
    ),
    readArtist: vi.fn(() => Promise.resolve(null)),
    listTracks: vi.fn(() => Promise.resolve([TRACK])),
    listLiked: vi.fn(() => Promise.resolve([])),
    listSongs: vi.fn(() => Promise.resolve({ tracks: [], total: 0, totalSeconds: 0 })),
    readArtistLinks: vi.fn(() => Promise.resolve(null)),
    listPicks: vi.fn(() => Promise.resolve([TRACK])),
    listCatalogue: vi.fn(() => Promise.resolve([])),
    listGenres: vi.fn(() => Promise.resolve(['Indie'])),
    countGenres: vi.fn(() => Promise.resolve([{ name: 'Indie', albums: 1, songs: 1 }])),
    listInGenre: vi.fn(() => Promise.resolve([])),
    search: vi.fn(() => Promise.resolve({ tracks: [TRACK], albums: [], artists: [] })),
    readLyrics: vi.fn(() =>
      Promise.resolve({ isSynced: true, lines: [{ atMs: 1000, text: 'Words' }] }),
    ),
    readTrackFile: vi.fn(() =>
      Promise.resolve({
        path: '/music/caramel.flac',
        codec: 'flac',
        container: 'flac',
        isLossless: true,
        bitrateKbps: 1492,
      }),
    ),
    readAlbumArtwork: vi.fn(() => Promise.resolve('/cache/music/album.webp')),
    readArtistImage: vi.fn(() => Promise.resolve(null)),
    readArtistBanner: vi.fn(() => Promise.resolve(null)),
    readArtistPicture: vi.fn(() => Promise.resolve(null)),
    keepArtist: vi.fn(() => Promise.resolve(true)),
    dropArtist: vi.fn(() => Promise.resolve(true)),
  };

  const playlists: PlaylistService = {
    list: vi.fn(() => Promise.resolve([PLAYLIST])),
    read: vi.fn(() => Promise.resolve(null)),
    fillsItself: vi.fn(() => Promise.resolve(false)),
    findSongs: vi.fn(() => Promise.resolve([])),
    replaceEntries: vi.fn(() => Promise.resolve(null)),
    create: vi.fn(() => Promise.resolve(PLAYLIST)),
    update: vi.fn(() => Promise.resolve(null)),
    remove: vi.fn(() => Promise.resolve(false)),
    add: vi.fn(() => Promise.resolve(1)),
    move: vi.fn(() => Promise.resolve(true)),
    dropMany: vi.fn(() => Promise.resolve(0)),
    drop: vi.fn(() => Promise.resolve(true)),
    readArtwork: vi.fn(() => Promise.resolve(null)),
    saveArtwork: vi.fn(() => Promise.resolve(null)),
    dropArtwork: vi.fn(() => Promise.resolve(false)),
    link: vi.fn(() => Promise.resolve(true)),
    unlink: vi.fn(() => Promise.resolve(true)),
  };

  const music = {
    library,
    playlists,
    playedFrom: {
      record: vi.fn(() => Promise.resolve()),
      list: vi.fn(() =>
        Promise.resolve([
          { kind: 'mix' as const, id: 'decade-2020' },
          { kind: 'playlist' as const, id: 'gone' },
          { kind: 'album' as const, id: ALBUM_ID },
          { kind: 'liked' as const, id: null },
        ]),
      ),
    },
    preferences: {
      read: vi.fn<MusicPreferenceStore['read']>(() => Promise.resolve(PREFERENCES)),
      change: vi.fn<MusicPreferenceStore['change']>((_profileId, change) =>
        Promise.resolve({
          ...PREFERENCES,
          ...(change.country === undefined ? {} : { country: change.country }),
          ...(change.hidden === undefined ? {} : { hidden: change.hidden }),
        }),
      ),
    },
    devices: {
      list: vi.fn(() => []),
      report: vi.fn(() => true),
      command: vi.fn(() => false),
      playingOn: vi.fn(() => null),
      controllerOf: vi.fn(() => null),
      remoteFor: vi.fn(() => null),
      order: vi.fn(() => false),
    },
    pictures: {
      cover: vi.fn<CataloguePictures['cover']>(() => Promise.resolve(null)),
      artistPicture: vi.fn<CataloguePictures['artistPicture']>(() => Promise.resolve(null)),
      namedCover: vi.fn(() => Promise.resolve(null)),
      learnNamedCover: vi.fn(() => Promise.resolve()),
      findReleaseCovers: vi.fn(() => Promise.resolve()),
      whileListRead: async <List>(reading: Promise<List>) => reading,
      releaseCover: vi.fn(() => Promise.resolve(null)),
      knowsCover: vi.fn(() => Promise.resolve(false)),
      knowsArtistPicture: vi.fn(() => Promise.resolve(false)),
      knowsNamedCover: vi.fn(() => Promise.resolve(false)),
      knowsReleaseCover: vi.fn(() => Promise.resolve(false)),
    },
    corrections: {
      search: vi.fn(() => Promise.resolve([])),
      correct: vi.fn(() => Promise.resolve(false)),
      forget: vi.fn(() => Promise.resolve(false)),
    },
    merges: {
      aliasesOf: vi.fn(() => Promise.resolve(null)),
      merge: vi.fn(() => Promise.resolve(false)),
      separate: vi.fn(() => Promise.resolve(null)),
      search: vi.fn(() => Promise.resolve([])),
      match: vi.fn(() => Promise.resolve(null)),
    },
    stories: {
      about: vi.fn(() => Promise.resolve({ bio: null, sourceUrl: null, missing: [] })),
      knows: vi.fn(() => false),
    },
    stream: vi.fn(() =>
      Promise.resolve({
        body: new ReadableStream<Uint8Array>(),
        contentType: 'audio/flac',
        status: 206,
        contentRange: 'bytes 0-99/1000',
        contentLength: '100',
      }),
    ),
    readImage: vi.fn(() => Promise.resolve(new Uint8Array([1, 2, 3]))),
    mixes: {
      list: vi.fn(() => Promise.resolve([MIX])),
      read: vi.fn((_viewer, mixId: string) => Promise.resolve(mixId === MIX.id ? MIX : null)),
      forget: vi.fn(),
      forgetEveryone: vi.fn(() => 0),
      prepare: vi.fn(() => Promise.resolve()),
    },
  } satisfies MusicServices;

  return music;
};

const build = () => {
  const profiles = createMemoryProfileService();
  const { auth, settings, store } = createMemoryAuth();
  const music = fakeMusic();
  const permissions = createMemoryPermissionService();

  const app = createApp({
    auth,
    settings,
    permissions,
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library: createMemoryLibraryService(),
    playback: createMemoryPlaybackService(),
    segments: createMemorySegmentService(),
    subtitles: createMemorySubtitleService({}),
    profiles,
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
    music,
  });

  return { app, auth, music, permissions, profiles, store };
};

const listening = async (context: ReturnType<typeof build>) => {
  const cookie = await signUpForTest(context.app, context.auth, {
    name: 'Dan',
    email: 'dan@valence.local',
    password: 'a-long-password',
  });
  const accountId = context.store.user[0]?.id ?? '';

  await context.profiles.ensureDefault(accountId, 'Dan');

  return {
    ask: (path: string, init: { method?: string; body?: string; range?: string } = {}) =>
      context.app.request(`${BASE}${path}`, {
        method: init.method ?? 'GET',
        headers: {
          cookie,
          origin: BASE,
          'content-type': 'application/json',
          ...(init.range === undefined ? {} : { range: init.range }),
        },
        ...(init.body === undefined ? {} : { body: init.body }),
      }),
  };
};

const PREFERENCES: MusicPreferences = {
  country: null,
  homeCountry: 'GB',
  order: [],
  hidden: [],
  hero: null,
  heroLeavesOutRequests: true,
  blockedArtists: [],
  blockedGenres: [],
};

let context: ReturnType<typeof build>;

beforeEach(() => {
  context = build();
});

describe('the music routes', () => {
  it('keep music to somebody signed in', async () => {
    const response = await context.app.request(`${BASE}/api/music/albums`);

    expect(response.status).toBe(401);
  });

  it('read and change what the profile chose for its music, keeping out a bad section', async () => {
    const me = await listening(context);

    const read = await me.ask('/api/music/preferences');
    const changed = await me.ask('/api/music/preferences', {
      method: 'PATCH',
      body: JSON.stringify({ country: 'SE', hidden: ['popularStations'] }),
    });
    const refused = await me.ask('/api/music/preferences', {
      method: 'PATCH',
      body: JSON.stringify({ hidden: ['weather'] }),
    });

    expect(await read.json()).toEqual(PREFERENCES);
    expect(await changed.json()).toMatchObject({ country: 'SE', hidden: ['popularStations'] });
    expect(refused.status).toBe(400);
    expect(context.music.preferences.change).toHaveBeenCalledTimes(1);
  });

  it('list the albums a viewer can see', async () => {
    const me = await listening(context);

    const response = await me.ask('/api/music/albums?order=recent');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ albums: [ALBUM] });
    expect(context.music.library.listAlbums).toHaveBeenCalledWith(expect.anything(), {
      order: 'recent',
    });
  });

  it('list only the compilations where asked', async () => {
    const me = await listening(context);

    await me.ask('/api/music/albums?compilations=true');

    expect(context.music.library.listAlbums).toHaveBeenCalledWith(expect.anything(), {
      onlyCompilations: true,
    });
  });

  it('read an album with its tracks, and say when there is no such album', async () => {
    const me = await listening(context);

    expect((await me.ask(`/api/music/albums/${ALBUM_ID}`)).status).toBe(200);
    expect((await me.ask(`/api/music/albums/${ARTIST_ID}`)).status).toBe(404);
  });

  it('serve an album’s cover as a picture', async () => {
    const me = await listening(context);

    const response = await me.ask(`/api/music/albums/${ALBUM_ID}/artwork`);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/webp');
  });

  it('serve an album’s cover narrowed where a narrowed copy is asked for', async () => {
    const me = await listening(context);
    const cover = await sharp({
      create: { width: 1000, height: 1000, channels: 3, background: '#336699' },
    })
      .png()
      .toBuffer();

    vi.mocked(context.music.readImage).mockResolvedValueOnce(new Uint8Array(cover));

    const response = await me.ask(`/api/music/albums/${ALBUM_ID}/artwork?size=small`);
    const read = await sharp(Buffer.from(await response.arrayBuffer())).metadata();

    expect(response.status).toBe(200);
    expect(read.width).toBe(342);
  });

  it('stream a track at the quality asked for, passing the range through', async () => {
    const me = await listening(context);

    const response = await me.ask(`/api/music/tracks/${TRACK_ID}/stream?quality=normal`, {
      range: 'bytes=0-99',
    });

    expect(response.status).toBe(206);
    expect(response.headers.get('content-range')).toBe('bytes 0-99/1000');
    expect(response.headers.get('accept-ranges')).toBe('bytes');
    expect(context.music.stream).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/music/caramel.flac' }),
      { kind: 'encoded', kbps: 160 },
      'bytes=0-99',
    );
  });

  it('stream the file as it is where nobody asked for less', async () => {
    const me = await listening(context);

    await me.ask(`/api/music/tracks/${TRACK_ID}/stream`);

    expect(context.music.stream).toHaveBeenCalledWith(
      expect.anything(),
      { kind: 'original' },
      null,
    );
  });

  it('hand a device being cast to an address for one track that needs nobody signed in', async () => {
    const me = await listening(context);

    const asked = await me.ask(`/api/music/tracks/${TRACK_ID}/cast?quality=normal`, {
      method: 'POST',
    });
    const { address } = z.object({ address: z.string() }).parse(await asked.json());
    const read = await context.app.request(`${BASE}${address}`, {
      headers: { range: 'bytes=0-99' },
    });
    const forged = await context.app.request(`${BASE}/api/music/cast/${'a'.repeat(43)}`);

    expect(read.status).toBe(206);
    expect(context.music.stream).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/music/caramel.flac' }),
      { kind: 'encoded', kbps: 160 },
      'bytes=0-99',
    );
    expect(forged.status).toBe(404);
  });

  it('refuse a cast address to somebody not signed in', async () => {
    const response = await context.app.request(`${BASE}/api/music/tracks/${TRACK_ID}/cast`, {
      method: 'POST',
      headers: { origin: BASE },
    });

    expect(response.status).toBe(401);
  });

  it('read a track’s lyrics', async () => {
    const me = await listening(context);

    const response = await me.ask(`/api/music/tracks/${TRACK_ID}/lyrics`);

    expect(await response.json()).toEqual({
      isSynced: true,
      lines: [{ atMs: 1000, text: 'Words' }],
    });
  });

  it('search songs, albums and artists, and the playlists named like it', async () => {
    const me = await listening(context);

    const response = await me.ask('/api/music/search?q=sunday');

    expect(await response.json()).toMatchObject({ tracks: [TRACK], playlists: [PLAYLIST] });
  });

  it('leave out playlists that are not named like the search', async () => {
    const me = await listening(context);

    const response = await me.ask('/api/music/search?q=caramel');

    expect(await response.json()).toMatchObject({ playlists: [] });
  });

  it('read tracks back by id', async () => {
    const me = await listening(context);

    await me.ask(`/api/music/tracks?ids=${TRACK_ID},${ALBUM_ID}`);

    expect(context.music.library.listTracks).toHaveBeenCalledWith(expect.anything(), [
      TRACK_ID,
      ALBUM_ID,
    ]);
  });

  it('follow an artist for the profile listening', async () => {
    const me = await listening(context);

    const response = await me.ask(`/api/music/artists/${ARTIST_ID}/favourite`, { method: 'PUT' });

    expect(await response.json()).toEqual({ isFavourite: true });
  });

  it('let a song be liked like anything else', async () => {
    const me = await listening(context);

    const response = await me.ask(`/api/media/${TRACK_ID}/favourite`, { method: 'PUT' });

    expect(response.status).toBe(204);
  });

  it('make a playlist', async () => {
    const me = await listening(context);

    const response = await me.ask('/api/playlists', {
      method: 'POST',
      body: JSON.stringify({ name: 'Sunday morning' }),
    });

    expect(response.status).toBe(201);
    expect(context.music.playlists.create).toHaveBeenCalledWith(expect.anything(), {
      name: 'Sunday morning',
    });
  });

  it('refuse to change somebody else’s playlist', async () => {
    const me = await listening(context);

    const response = await me.ask(`/api/playlists/${PLAYLIST_ID}`, {
      method: 'PATCH',
      body: JSON.stringify({ isShared: true }),
    });

    expect(response.status).toBe(404);
  });

  it('refuse to let somebody who does not manage profiles clear a playlist nobody owns', async () => {
    const me = await listening(context);

    await me.ask(`/api/playlists/${PLAYLIST_ID}`, { method: 'DELETE' });

    expect(context.music.playlists.remove).toHaveBeenCalledWith(
      expect.anything(),
      PLAYLIST_ID,
      false,
    );
  });

  it('let somebody who manages profiles clear a playlist nobody owns any more', async () => {
    const me = await listening(context);

    context.permissions.state.overrides[context.store.user[0]?.id ?? ''] = [
      { permission: 'account.manage', effect: 'allow' },
    ];

    await me.ask(`/api/playlists/${PLAYLIST_ID}`, { method: 'DELETE' });

    expect(context.music.playlists.remove).toHaveBeenCalledWith(
      expect.anything(),
      PLAYLIST_ID,
      true,
    );
  });

  it('refuse to add to, move or take out of a smart playlist, saying why', async () => {
    const me = await listening(context);

    vi.mocked(context.music.playlists.fillsItself).mockResolvedValue(true);

    const added = await me.ask(`/api/playlists/${PLAYLIST_ID}/entries`, {
      method: 'POST',
      body: JSON.stringify({ mediaItemIds: [PLAYLIST_ID] }),
    });

    expect(added.status).toBe(409);
    expect(await added.json()).toMatchObject({ code: 'error.music.aSmartPlaylistFillsItself' });
    expect(
      (
        await me.ask(`/api/playlists/${PLAYLIST_ID}/entries/${PLAYLIST_ID}`, {
          method: 'PATCH',
          body: JSON.stringify({ afterEntryId: null }),
        })
      ).status,
    ).toBe(409);
    expect(
      (await me.ask(`/api/playlists/${PLAYLIST_ID}/entries/${PLAYLIST_ID}`, { method: 'DELETE' }))
        .status,
    ).toBe(409);
    expect(context.music.playlists.add).not.toHaveBeenCalled();
  });

  it('refuse rules for a playlist filled by hand', async () => {
    const me = await listening(context);

    const ruled = await me.ask(`/api/playlists/${PLAYLIST_ID}`, {
      method: 'PATCH',
      body: JSON.stringify({ rules: { rules: [], order: 'random', limit: null } }),
    });

    expect(ruled.status).toBe(409);
    expect(context.music.playlists.update).not.toHaveBeenCalled();
  });

  it('list the genres of the albums the profile can hear', async () => {
    const me = await listening(context);

    const answer = await me.ask('/api/music/genres');

    expect(answer.status).toBe(200);
    expect(await answer.json()).toEqual({ genres: ['Indie'] });
  });

  it('list the mixes made for the profile listening, saying how many songs each has', async () => {
    const me = await listening(context);

    const response = await me.ask('/api/music/mixes');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      mixes: [
        {
          id: 'decade-2020',
          kind: 'decade',
          title: '2020s Mix',
          detail: 'Music from the 2020s',
          trackCount: 1,
          ownedCount: 1,
          coverAlbumIds: [ALBUM_ID],
          coverUrls: [],
          faces: [],
        },
      ],
    });
  });

  it('list where the profile played from lately, leaving out a place that has gone', async () => {
    const me = await listening(context);

    const response = await me.ask('/api/music/recently-played');
    const read = z
      .object({ items: z.array(z.object({ kind: z.string() }).passthrough()) })
      .parse(await response.json());

    expect(response.status).toBe(200);
    expect(read.items.map((item) => item.kind)).toEqual(['mix', 'album', 'liked']);
    expect(read.items[0]).toMatchObject({ mix: { id: 'decade-2020', trackCount: 1 } });
    expect(context.music.library.listAlbums).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ ids: [ALBUM_ID] }),
    );
  });

  it('send a newer kind of mix to an app that names it, and to one that names none as a genre mix', async () => {
    const best = { ...MIX, id: 'best-of-a', kind: 'bestOf' as const, title: 'Best of A' };

    context.music.mixes.list.mockResolvedValue([MIX, best]);
    context.music.mixes.read.mockResolvedValue(best);

    const me = await listening(context);
    const kindsOf = async (path: string) =>
      z
        .object({ mixes: z.array(z.object({ id: z.string(), kind: z.string() })) })
        .parse(await (await me.ask(path)).json())
        .mixes.map((mix) => `${mix.id}:${mix.kind}`);
    const kindOf = async (path: string) =>
      z.object({ kind: z.string() }).parse(await (await me.ask(path)).json()).kind;

    expect(await kindsOf('/api/music/mixes')).toEqual(['decade-2020:decade', 'best-of-a:genre']);
    expect(await kindsOf('/api/music/mixes?kinds=decade,bestOf')).toEqual([
      'decade-2020:decade',
      'best-of-a:bestOf',
    ]);
    expect(await kindsOf('/api/music/mixes?kinds=bestOf')).toEqual(['best-of-a:bestOf']);
    expect(await kindOf('/api/music/mixes/best-of-a')).toBe('genre');
    expect(await kindOf('/api/music/mixes/best-of-a?kinds=bestOf')).toBe('bestOf');
  });

  it('read a mix with its songs, and say when there is no such mix today', async () => {
    const me = await listening(context);

    const found = await me.ask('/api/music/mixes/decade-2020');

    expect(found.status).toBe(200);
    expect(await found.json()).toMatchObject({ id: 'decade-2020', tracks: [TRACK] });
    expect(context.music.library.listTracks).toHaveBeenCalledWith(expect.anything(), [TRACK_ID]);
    expect((await me.ask('/api/music/mixes/decade-1950')).status).toBe(404);
  });

  it('read a mix with where each song the library does not have plays its preview', async () => {
    const song = { title: 'Glue', artist: 'Bicep', album: 'Bicep', coverUrl: null, before: 0 };

    context.music.mixes.read.mockResolvedValueOnce({ ...MIX, suggested: [song] });

    const me = await listening(context);
    const found = await me.ask('/api/music/mixes/decade-2020');

    expect(await found.json()).toMatchObject({
      suggested: [
        {
          ...song,
          previewUrl: '/api/music/catalogue/named-previews?title=Glue&artist=Bicep&album=Bicep',
        },
      ],
    });
  });

  it('keep mixes to somebody signed in', async () => {
    expect((await context.app.request(`${BASE}/api/music/mixes`)).status).toBe(401);
  });

  it('refuse a command for a device that is not the listener’s', async () => {
    const me = await listening(context);

    const response = await me.ask('/api/music/devices/somebody-else/command', {
      method: 'POST',
      body: JSON.stringify({ fromClientId: 'mine', command: { kind: 'pause' } }),
    });

    expect(response.status).toBe(404);
  });

  it('answer nothing on a server built without music', async () => {
    const bare = createApp({
      auth: createMemoryAuth().auth,
      settings: createMemoryAuth().settings,
      countUsers: () => Promise.resolve(1),
      promoteToAdmin: () => Promise.resolve(null),
      library: createMemoryLibraryService(),
      playback: createMemoryPlaybackService(),
      segments: createMemorySegmentService(),
      subtitles: createMemorySubtitleService({}),
      progress: createMemoryWatchProgressService(),
      favourites: createMemoryFavouriteService(),
      ratings: createMemoryRatingService(),
    });

    expect((await bare.request(`${BASE}/api/music/albums`)).status).not.toBe(200);
  });

  it('counts each linked server’s picture lookups apart from the others’', async () => {
    const app = new OpenAPIHono();

    registerMusicRoutes(app, {
      viewerOf: () => Promise.resolve(asTheServer),
      music: fakeMusic(),
      requires: () => Promise.resolve(true),
      peerOf: (headers) => headers.get('x-peer') ?? undefined,
    });

    const asking = (peer: string, title: string) =>
      app.request(`${BASE}/api/music/catalogue/named-covers?title=${title}&artist=B`, {
        headers: { 'x-peer': peer },
      });

    for (let count = 0; count < 240; count += 1) {
      await asking('den', `A${count.toString()}`);
    }

    expect((await asking('den', 'another')).status).toBe(429);
    expect((await asking('attic', 'another')).status).not.toBe(429);
  });

  it('says it is still looking for a cover it does not know yet, rather than keeping the page waiting', async () => {
    const app = new OpenAPIHono();
    const music = fakeMusic();

    music.pictures.knowsCover.mockResolvedValue(false);
    music.pictures.cover.mockReturnValue(new Promise(() => {}));
    registerMusicRoutes(app, {
      viewerOf: () => Promise.resolve(asTheServer),
      music,
      requires: () => Promise.resolve(true),
    });

    const answer = await app.request(
      `${BASE}/api/music/catalogue/covers/8a103b36-a632-425f-8980-da934b0c1eb3?title=A&artist=B&type=album`,
      { headers: { prefer: 'respond-async' } },
    );

    expect(answer.status).toBe(202);
    expect(music.pictures.cover).toHaveBeenCalledWith('8a103b36-a632-425f-8980-da934b0c1eb3', {
      title: 'A',
      artist: 'B',
      type: 'album',
    });
  });

  it('looks a record’s cover up by its kind where the address says it is a single or an EP', async () => {
    const app = new OpenAPIHono();
    const music = fakeMusic();

    registerMusicRoutes(app, {
      viewerOf: () => Promise.resolve(asTheServer),
      music,
      requires: () => Promise.resolve(true),
    });

    await app.request(`${BASE}/api/music/catalogue/named-covers?title=Echo&artist=Low&type=single`);

    expect(music.pictures.namedCover).toHaveBeenCalledWith({
      title: 'Echo',
      artist: 'Low',
      type: 'single',
    });
  });

  it('plays a Deezer preview through the server by its track, from a fresh link, a range at a time, and nothing else', async () => {
    const app = new OpenAPIHono();
    const preview = 'https://cdnt-preview.dzcdn.net/api/1/1/a.mp3?hdnea=exp=1';
    const linkOf = vi.fn(async (trackId: number) =>
      Promise.resolve(
        trackId === 7 ? preview : trackId === 8 ? 'https://example.test/a.mp3' : null,
      ),
    );
    const reachPreview = vi.fn(async () =>
      Promise.resolve(
        new Response(new Uint8Array([1, 2]), {
          status: 206,
          headers: {
            'content-type': 'audio/mpeg',
            'content-range': 'bytes 0-1/10',
            'accept-ranges': 'bytes',
            'set-cookie': 'from=deezer',
          },
        }),
      ),
    );

    registerMusicRoutes(app, {
      viewerOf: () => Promise.resolve(asTheServer),
      music: {
        ...fakeMusic(),
        previews: {
          knows: () => true,
          find: () => Promise.resolve(null),
          linkOf,
          warm: vi.fn(),
          lengthOf: () => null,
        },
      },
      requires: () => Promise.resolve(true),
      reachPreview,
    });

    const played = await app.request(`${BASE}/api/music/catalogue/deezer-previews/7`, {
      headers: { range: 'bytes=0-1' },
    });

    expect(played.status).toBe(206);
    expect(played.headers.get('content-type')).toBe('audio/mpeg');
    expect(played.headers.get('content-range')).toBe('bytes 0-1/10');
    expect(played.headers.get('set-cookie')).toBeNull();
    expect(reachPreview).toHaveBeenCalledWith(
      preview,
      expect.objectContaining({ headers: { range: 'bytes=0-1' } }),
    );
    expect((await app.request(`${BASE}/api/music/catalogue/deezer-previews/8`)).status).toBe(404);
    expect((await app.request(`${BASE}/api/music/catalogue/deezer-previews/9`)).status).toBe(404);
    expect((await app.request(`${BASE}/api/music/catalogue/deezer-previews/x`)).status).toBe(404);
    expect(reachPreview).toHaveBeenCalledTimes(1);
  });

  it('finds a named song’s preview, says while it looks and once it is ready, and plays it', async () => {
    const app = new OpenAPIHono();
    const preview = 'https://cdnt-preview.dzcdn.net/api/1/1/b.mp3?hdnea=exp=1';
    const found = new Map<string, number | null>();
    const find = vi.fn(async ({ title }: { title: string }) => {
      const answer = title === 'Glue' ? 11 : null;

      found.set(title, answer);

      return Promise.resolve(answer);
    });
    const reachPreview = vi.fn(async () =>
      Promise.resolve(
        new Response(new Uint8Array([1]), {
          status: 200,
          headers: { 'content-type': 'audio/mpeg' },
        }),
      ),
    );

    registerMusicRoutes(app, {
      viewerOf: () => Promise.resolve(asTheServer),
      music: {
        ...fakeMusic(),
        previews: {
          knows: ({ title }) => found.has(title),
          find,
          linkOf: (trackId) => Promise.resolve(trackId === 11 ? preview : null),
          warm: vi.fn(),
          lengthOf: () => null,
        },
      },
      requires: () => Promise.resolve(true),
      reachPreview,
    });

    const named = (title: string) =>
      `${BASE}/api/music/catalogue/named-previews?title=${title}&artist=Bicep&album=Bicep`;
    const minimal = { prefer: 'respond-async, return=minimal' };

    expect((await app.request(named('Glue'), { headers: minimal })).status).toBe(202);
    await vi.waitFor(() => {
      expect(found.has('Glue')).toBe(true);
    });
    expect(find).toHaveBeenCalledWith({ title: 'Glue', artist: 'Bicep', album: 'Bicep' });
    expect((await app.request(named('Glue'), { headers: minimal })).status).toBe(204);
    expect(reachPreview).not.toHaveBeenCalled();

    const played = await app.request(named('Glue'));

    expect(played.status).toBe(200);
    expect(played.headers.get('content-type')).toBe('audio/mpeg');
    expect(reachPreview).toHaveBeenCalledWith(preview, expect.anything());
    expect((await app.request(named('Vale'))).status).toBe(404);
    expect(
      (await app.request(`${BASE}/api/music/catalogue/named-previews?title=Glue`)).status,
    ).toBe(404);
  });

  it('fills in the length of a mix’s song the library lacks, where its preview has been found', async () => {
    const app = new OpenAPIHono();
    const music = fakeMusic();
    const song = { title: 'Glue', artist: 'Bicep', album: null, coverUrl: null, before: 0 };

    music.mixes.read.mockResolvedValueOnce({ ...MIX, suggested: [song] });
    registerMusicRoutes(app, {
      viewerOf: () => Promise.resolve(asTheServer),
      music: {
        ...music,
        previews: {
          knows: () => true,
          find: () => Promise.resolve(null),
          linkOf: () => Promise.resolve(null),
          warm: vi.fn(),
          lengthOf: ({ title }) => (title === 'Glue' ? 268 : null),
        },
      },
      requires: () => Promise.resolve(true),
    });

    const answer = await app.request(`${BASE}/api/music/mixes/${MIX.id}`);

    expect(await answer.json()).toMatchObject({ suggested: [{ title: 'Glue', seconds: 268 }] });
  });

  it('reads an artist’s top songs for whoever asks', async () => {
    const app = new OpenAPIHono();
    const music = fakeMusic();
    const topSongs = vi.fn(async () =>
      Promise.resolve({
        songs: [
          {
            title: 'Glue',
            album: 'Bicep',
            seconds: 268,
            previewUrl: null,
            coverUrl: null,
            track: null,
          },
        ],
      }),
    );

    registerMusicRoutes(app, {
      viewerOf: () => Promise.resolve(asTheServer),
      music: { ...music, topSongs },
      requires: () => Promise.resolve(true),
    });

    const answer = await app.request(`${BASE}/api/music/catalogue/top-songs?artist=Bicep`);

    expect(await answer.json()).toEqual({
      songs: [
        {
          title: 'Glue',
          album: 'Bicep',
          seconds: 268,
          previewUrl: null,
          coverUrl: null,
          track: null,
        },
      ],
    });
    expect(topSongs).toHaveBeenCalledWith(asTheServer, 'Bicep');
  });

  it('marks the songs of a mix and an artist’s top songs the library lacks that are already asked for', async () => {
    const app = new OpenAPIHono();
    const music = fakeMusic();
    const lacked = { album: null, coverUrl: null, before: 0 };
    const top = { album: 'Bicep', seconds: 268, previewUrl: null, coverUrl: null, track: null };

    music.mixes.read.mockResolvedValueOnce({
      ...MIX,
      suggested: [
        { ...lacked, title: 'Glue', artist: 'Bicep' },
        { ...lacked, title: 'Apricots', artist: 'Bicep' },
      ],
    });
    registerMusicRoutes(app, {
      viewerOf: () => Promise.resolve(asTheServer),
      music: {
        ...music,
        topSongs: () =>
          Promise.resolve({
            songs: [
              { ...top, title: 'Glue' },
              { ...top, title: 'Atlas' },
            ],
          }),
      },
      requires: () => Promise.resolve(true),
      everyRequest: () =>
        Promise.resolve([aShownRequest({ kind: 'song', title: 'Glue', artistName: 'Bicep' })]),
    });

    const mix = await app.request(`${BASE}/api/music/mixes/${MIX.id}`);
    const songs = await app.request(`${BASE}/api/music/catalogue/top-songs?artist=Bicep`);

    const { suggested } = MusicMixSchema.parse(await mix.json());
    const artistSongs = ArtistTopSongsSchema.parse(await songs.json());

    expect(suggested.map((song) => song.isRequested)).toEqual([true, undefined]);
    expect(artistSongs.songs.map((song) => song.isRequested)).toEqual([true, undefined]);
  });

  it('never lets the asker choose whose photograph an artist is given', async () => {
    const app = new OpenAPIHono();
    const music = fakeMusic();

    registerMusicRoutes(app, {
      viewerOf: () => Promise.resolve(asTheServer),
      music,
      requires: () => Promise.resolve(true),
    });

    await app.request(`${BASE}/api/music/catalogue/artists/picture?name=Someone&apple=12345`);

    expect(music.pictures.artistPicture).toHaveBeenCalledWith('Someone', null);
  });

  it('lets a browser keep a face that only stands in for a minute, and a settled one for a week', async () => {
    const app = new OpenAPIHono();
    const music = fakeMusic();
    const face = { body: new Uint8Array([1]).buffer, contentType: 'image/jpeg' };

    music.pictures.knowsArtistPicture.mockResolvedValue(true);
    music.pictures.artistPicture
      .mockResolvedValueOnce({ ...face, isStandIn: true })
      .mockResolvedValueOnce(face);
    registerMusicRoutes(app, {
      viewerOf: () => Promise.resolve(asTheServer),
      music,
      requires: () => Promise.resolve(true),
    });

    const address = `${BASE}/api/music/catalogue/artists/picture?name=Someone`;

    expect((await app.request(address)).headers.get('cache-control')).toBe('private, max-age=60');
    expect((await app.request(address)).headers.get('cache-control')).toBe(
      'private, max-age=604800',
    );
  });

  it('says a cover is ready without sending it to a caller that fetches it itself', async () => {
    const app = new OpenAPIHono();
    const music = fakeMusic();
    const address = `${BASE}/api/music/catalogue/covers/8a103b36-a632-425f-8980-da934b0c1eb3?title=A&artist=B`;

    music.pictures.knowsCover.mockResolvedValue(true);
    music.pictures.cover.mockResolvedValue({
      body: new Uint8Array([1, 2, 3]).buffer,
      contentType: 'image/jpeg',
    });
    registerMusicRoutes(app, {
      viewerOf: () => Promise.resolve(asTheServer),
      music,
      requires: () => Promise.resolve(true),
    });

    const minimal = await app.request(address, {
      headers: { prefer: 'respond-async, return=minimal' },
    });
    const whole = await app.request(address, { headers: { prefer: 'respond-async' } });

    expect(minimal.status).toBe(204);
    expect((await minimal.arrayBuffer()).byteLength).toBe(0);
    expect(whole.status).toBe(200);
    expect((await whole.arrayBuffer()).byteLength).toBe(3);
  });

  it('counts asking after the same picture again only once, so a page waiting on it is not turned away', async () => {
    const app = new OpenAPIHono();

    registerMusicRoutes(app, {
      viewerOf: () => Promise.resolve(asTheServer),
      music: fakeMusic(),
      requires: () => Promise.resolve(true),
      peerOf: () => 'den',
    });

    for (let count = 0; count < 300; count += 1) {
      const answer = await app.request(
        `${BASE}/api/music/catalogue/named-covers?title=A&artist=B`,
        {
          headers: { prefer: 'respond-async' },
        },
      );

      expect(answer.status).not.toBe(429);
    }
  });

  it('starts finding a playlist’s missing covers as soon as the playlist is read, once a while', async () => {
    const app = new OpenAPIHono();
    const music = fakeMusic();
    const releaseId = '8a103b36-a632-425f-8980-da934b0c1eb3';
    const missing = (title: string, album: string, release: string | null) => ({
      id: '0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f01',
      position: 0,
      addedAt: '2026-10-05T00:00:00.000Z',
      item: null,
      missing: { title, artist: 'Bicep', album, releaseId: release, coverUrl: null },
    });

    const detail = {
      playlist: {
        id: '0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f02',
        name: 'Weekly Jams',
        description: null,
        isShared: false,
        isOrdered: false,
        isMine: true,
        owner: null,
        entryCount: 0,
        lostCount: 0,
        missingCount: 2,
        durationSeconds: 0,
        artworkAlbumIds: [],
        hasOwnArtwork: false,
        catalogueUrl: null,
        isPreview: false,
        isSmart: false,
        rules: null,
        updatedAt: '2026-10-05T00:00:00.000Z',
      },
      entries: [
        missing('Apricots', 'Isles', releaseId),
        {
          ...missing('Glue', 'Bicep', null),
          missing: { ...missing('Glue', 'Bicep', null).missing, albumType: 'single' as const },
        },
      ],
    };

    registerMusicRoutes(app, {
      viewerOf: () => Promise.resolve(asTheServer),
      music: { ...music, playlists: { ...music.playlists, read: () => Promise.resolve(detail) } },
      requires: () => Promise.resolve(true),
    });

    await app.request(`${BASE}/api/playlists/0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f02`);

    await vi.waitFor(() => {
      expect(music.pictures.releaseCover).toHaveBeenCalledWith(releaseId, {
        title: 'Isles',
        artist: 'Bicep',
        type: null,
      });
      expect(music.pictures.namedCover).toHaveBeenCalledWith({
        title: 'Bicep',
        artist: 'Bicep',
        type: 'single',
      });
    });

    await app.request(`${BASE}/api/playlists/0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f02`);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(music.pictures.releaseCover).toHaveBeenCalledTimes(1);
    expect(music.pictures.findReleaseCovers).toHaveBeenCalledTimes(1);
  });

  it('does not count a picture lookup the cache answers', async () => {
    const app = new OpenAPIHono();
    const music = fakeMusic();

    music.pictures.knowsNamedCover.mockResolvedValue(true);
    registerMusicRoutes(app, {
      viewerOf: () => Promise.resolve(asTheServer),
      music,
      requires: () => Promise.resolve(true),
      peerOf: () => 'den',
    });

    for (let count = 0; count < 300; count += 1) {
      const answer = await app.request(`${BASE}/api/music/catalogue/named-covers?title=A&artist=B`);

      expect(answer.status).not.toBe(429);
    }
  });
});
