import { nameKey } from '@ValenceServer/music/nameKey';
import { seededShuffle } from '@ValenceServer/music/mixes/seededShuffle';
import type { CatalogueSong } from '@ValenceServer/music/MusicService';
import type { Mix, SuggestedSong } from '@ValenceServer/music/mixes/Mix';
import type { PlayCount } from '@ValenceServer/music/mixes/MusicPlays';
import type { DeezerSong } from '@ValenceServer/music/web/deezer/DeezerSong';
import { say } from '@ValenceI18n/say';
import { PLAYLIST_SEARCHES } from '@ValenceServer/music/mixes/PLAYLIST_SEARCHES';
import { artistPictureUrl } from '@ValenceServer/requests/musicBrainz/artistPictureUrl';
import { appleGenreOf } from '@ValenceServer/requests/apple/appleGenreOf';
import { rankRecommendations } from '@ValenceServer/music/mixes/rankRecommendations';
import { seedWeightOf } from '@ValenceServer/music/mixes/seedWeightOf';

type SongSources = {
  findArtist: (name: string) => Promise<number | null>;
  related: (artist: { name: string; id: number }) => Promise<string[]>;
  topSongs: (artistId: number) => Promise<DeezerSong[]>;
  albumSongs: (artist: string, title: string) => Promise<DeezerSong[]>;
  newRecords: () => Promise<{ artist: string; title: string }[]>;
  genreSongs: (appleGenre: number) => Promise<DeezerSong[]>;
  playlistSongs: (words: string) => Promise<DeezerSong[]>;
};

type SuggestedMixMaterial = {
  songs: readonly CatalogueSong[];
  lately: readonly PlayCount[];
  seed: string;
  sources: SongSources;
  blocked?: { artists: readonly string[]; genres: readonly string[] };
};

const TOP_ARTISTS = 5;

const NEW_ARTISTS = 10;

const SONGS_EACH_NEW_ARTIST = 3;

const BEYOND_THE_HITS = 10;

const DEEP_CUTS_EACH = 5;

const NEW_RECORDS = 6;

const SONGS_EACH_RECORD = 5;

const ENOUGH = 8;

const MOST_COVERS = 4;

const RADIOS = 8;

const RADIO_OWN_SONGS = 10;

const RADIO_RELATED = 4;

const RADIO_SONGS_EACH_RELATED = 4;

const RADIO_NAMED = 3;

const GENRES = 3;

const GENRE_SONGS = 25;

const DECADES = 2;

const PLAYLIST_SONGS = 30;

const MOODS = [
  {
    id: 'chill',
    words: PLAYLIST_SEARCHES.chill,
    title: () => say('server.music.mixes.chill'),
    detail: () => say('server.music.mixes.chillDetail'),
  },
  {
    id: 'workout',
    words: PLAYLIST_SEARCHES.workout,
    title: () => say('server.music.mixes.workout'),
    detail: () => say('server.music.mixes.workoutDetail'),
  },
  {
    id: 'focus',
    words: PLAYLIST_SEARCHES.focus,
    title: () => say('phone.aReader.aReadingLook.focus'),
    detail: () => say('server.music.mixes.focusDetail'),
  },
] as const;

/**
 * The key a song is matched on, so one heard of elsewhere is found in the library whatever its
 * spelling or capitals.
 *
 * @param artist - Who it is by.
 * @param title - What it is called.
 * @returns The key.
 */
const songKey = (artist: string, title: string): string => `${nameKey(artist)}|${nameKey(title)}`;

/**
 * What somebody listens to most — artists, genres or decades — from what they played lately, or from
 * how much of each the library holds where they have played little.
 *
 * @param songs - The songs there are.
 * @param lately - What they played lately.
 * @param keysOf - What each song counts towards.
 * @returns Each, most listened to first.
 */
const mostListenedOf = (
  songs: readonly CatalogueSong[],
  lately: readonly PlayCount[],
  keysOf: (song: CatalogueSong) => readonly string[],
): string[] => {
  const plays = new Map(lately.map((count) => [count.trackId, count.plays]));
  const weight = new Map<string, number>();

  for (const song of songs) {
    for (const key of keysOf(song)) {
      weight.set(key, (weight.get(key) ?? 0) + 1 + (plays.get(song.id) ?? 0) * 10);
    }
  }

  return [...weight].sort((one, other) => other[1] - one[1]).map(([key]) => key);
};

/**
 * A mix of songs heard of elsewhere: each one the library holds is played as itself, and each one
 * it does not is kept in its place to be asked for.
 *
 * @param found - The songs, in order.
 * @param owned - The library's songs, by the key they are matched on.
 * @param mix - What the mix is.
 * @returns The mix, or nothing where there are too few songs for one.
 */
const mixOf = (
  found: readonly DeezerSong[],
  owned: ReadonlyMap<string, CatalogueSong>,
  mix: Pick<Mix, 'id' | 'kind' | 'title' | 'detail'>,
): Mix | null => {
  const seen = new Set<string>();
  const trackIds: string[] = [];
  const albumsOf: (string | null)[] = [];
  const suggested: SuggestedSong[] = [];

  for (const song of found) {
    const key = songKey(song.artist, song.title);

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);

    const mine = owned.get(key);

    if (mine === undefined) {
      suggested.push({ ...song, before: trackIds.length });
    } else {
      trackIds.push(mine.id);
      albumsOf.push(mine.albumId);
    }
  }

  if (trackIds.length + suggested.length < ENOUGH) {
    return null;
  }

  return {
    ...mix,
    trackIds,
    suggested,
    coverAlbumIds: [...new Set(albumsOf.filter((albumId) => albumId !== null))].slice(
      0,
      MOST_COVERS,
    ),
    coverUrls: [
      ...new Set(suggested.flatMap((song) => (song.coverUrl === null ? [] : [song.coverUrl]))),
    ].slice(0, MOST_COVERS),
    faces: [],
  };
};

/**
 * Makes the mixes that reach beyond the library: New to You, the best-known songs of artists like
 * the ones somebody listens to whom the library has nothing of; Deep Cuts, the songs past the
 * hits of the artists they listen to most; and New Releases, songs from the records those artists
 * have just put out. A song the library holds is played as itself; one it does not is kept in the
 * mix to be asked for. A mix with too few songs to be worth playing is left out, and anything that
 * could not be read leaves that mix out rather than the others.
 *
 * @param material - The library's songs, what was played lately, the day's seed, and where songs
 *   from beyond the library are read from.
 * @returns The mixes.
 */
const buildSuggestedMixes = async ({
  songs,
  lately,
  seed,
  sources: given,
  blocked = { artists: [], genres: [] },
}: SuggestedMixMaterial): Promise<Mix[]> => {
  const blockedArtists = new Set(blocked.artists.map(nameKey));
  const blockedGenres = new Set(blocked.genres.map(nameKey));
  const isBlocked = (artist: string) => blockedArtists.has(nameKey(artist));
  const unblocked = async (found: Promise<DeezerSong[]>) =>
    (await found).filter((song) => !isBlocked(song.artist));
  const sources: SongSources = {
    ...given,
    related: async (artist) => (await given.related(artist)).filter((name) => !isBlocked(name)),
    topSongs: (artistId) => unblocked(given.topSongs(artistId)),
    albumSongs: (artist, title) => unblocked(given.albumSongs(artist, title)),
    genreSongs: (appleGenre) => unblocked(given.genreSongs(appleGenre)),
    playlistSongs: (words) => unblocked(given.playlistSongs(words)),
    newRecords: async () =>
      (await given.newRecords()).filter((record) => !isBlocked(record.artist)),
  };
  const owned = new Map<string, CatalogueSong>();

  for (const song of songs) {
    for (const artist of song.artists) {
      owned.set(songKey(artist.name, song.title), song);
    }
  }

  const libraryArtists = new Set(
    songs.flatMap((song) => song.artists.map((one) => nameKey(one.name))),
  );
  const top = mostListenedOf(songs, lately, (song) => song.artists.map((one) => one.name)).slice(
    0,
    Math.max(TOP_ARTISTS, RADIOS),
  );
  const ids = (
    await Promise.all(top.map(async (name) => ({ name, id: await sources.findArtist(name) })))
  ).flatMap(({ name, id }) => (id === null ? [] : [{ name, id }]));

  const newToYou = async (): Promise<Mix | null> => {
    const plays = new Map(lately.map((count) => [count.trackId, count.plays]));
    const seeds = await Promise.all(
      ids.slice(0, TOP_ARTISTS).map(async (one, rank) => {
        const similar = await sources.related(one);
        const played = songs
          .filter((song) =>
            song.artists.some((artist) => nameKey(artist.name) === nameKey(one.name)),
          )
          .reduce((sum, song) => sum + (plays.get(song.id) ?? 0), 0);

        return {
          name: one.name,
          weight: seedWeightOf(played, rank),
          similar: similar.map((name, at) => ({
            name,
            match: 1 - at / Math.max(similar.length, 1),
          })),
        };
      }),
    );
    const unique = rankRecommendations(seeds, {
      isLeftOut: (name) => libraryArtists.has(nameKey(name)),
      limit: NEW_ARTISTS,
    }).map((one) => one.name);
    const found = (
      await Promise.all(
        unique.map(async (name) => {
          const artistId = await sources.findArtist(name);

          return artistId === null ? [] : sources.topSongs(artistId);
        }),
      )
    ).flatMap((list) => list.slice(0, SONGS_EACH_NEW_ARTIST));

    return mixOf(seededShuffle(found, `${seed}:new-to-you`), owned, {
      id: 'new-to-you',
      kind: 'newToYou',
      title: say('server.music.mixes.newToYou'),
      detail: say('server.music.mixes.newToYouDetail'),
    });
  };

  const deepCuts = async (): Promise<Mix | null> => {
    const found = (
      await Promise.all(ids.slice(0, TOP_ARTISTS).map((one) => sources.topSongs(one.id)))
    ).flatMap((list) =>
      seededShuffle(list.slice(BEYOND_THE_HITS), `${seed}:deep-cuts`).slice(0, DEEP_CUTS_EACH),
    );

    return mixOf(seededShuffle(found, `${seed}:deep-cuts`), owned, {
      id: 'deep-cuts',
      kind: 'deepCuts',
      title: say('server.music.mixes.deepCuts'),
      detail: say('server.music.mixes.deepCutsDetail'),
    });
  };

  const newReleases = async (): Promise<Mix | null> => {
    const records = (await sources.newRecords()).slice(0, NEW_RECORDS);
    const found = (
      await Promise.all(records.map((record) => sources.albumSongs(record.artist, record.title)))
    ).flatMap((list) => list.slice(0, SONGS_EACH_RECORD));

    return mixOf(found, owned, {
      id: 'new-releases',
      kind: 'newReleases',
      title: say('server.music.mixes.newReleases'),
      detail: say('server.music.mixes.newReleasesDetail'),
    });
  };

  const radio = async (artist: { name: string; id: number }, at: number): Promise<Mix | null> => {
    const own = (await sources.topSongs(artist.id)).slice(0, RADIO_OWN_SONGS);
    const related = (await sources.related(artist)).slice(0, RADIO_RELATED);
    const theirs = (
      await Promise.all(
        related.map(async (name) => {
          const artistId = await sources.findArtist(name);

          return artistId === null ? [] : sources.topSongs(artistId);
        }),
      )
    ).flatMap((list) => list.slice(0, RADIO_SONGS_EACH_RELATED));

    const made = mixOf(seededShuffle([...own, ...theirs], `${seed}:radio:${artist.name}`), owned, {
      id: `radio-${(at + 1).toString()}`,
      kind: 'radio',
      title: say('server.music.mixes.artistRadio', { artist: artist.name }),
      detail: say('server.music.mixes.withArtistsAndMore', {
        artists: related.slice(0, RADIO_NAMED).join(', '),
      }),
    });

    return made === null
      ? null
      : {
          ...made,
          faces: [artist.name, ...related.slice(0, 2)].map((name) => ({
            id: `name:${name}`,
            name,
            albumId: null,
            pictureUrl: artistPictureUrl(name),
          })),
        };
  };

  const genres = new Map<number, string>();

  for (const name of mostListenedOf(songs, lately, (song) => song.genres)) {
    const appleGenre = appleGenreOf(name);

    if (
      appleGenre !== null &&
      !blockedGenres.has(nameKey(name)) &&
      !genres.has(appleGenre) &&
      genres.size < GENRES
    ) {
      genres.set(appleGenre, name);
    }
  }

  const discovery = async ([appleGenre, name]: readonly [number, string], at: number) => {
    const found = (await sources.genreSongs(appleGenre))
      .filter((song) => !owned.has(songKey(song.artist, song.title)))
      .slice(0, GENRE_SONGS);

    return mixOf(seededShuffle(found, `${seed}:genre:${name}`), owned, {
      id: `discovery-${(at + 1).toString()}`,
      kind: 'genreDiscovery',
      title: say('server.music.mixes.genreDiscovery', { genre: name }),
      detail: say('server.music.mixes.genreDiscoveryDetail', { genre: name }),
    });
  };

  const decades = mostListenedOf(songs, lately, (song) =>
    song.year === null ? [] : [(Math.floor(song.year / 10) * 10).toString()],
  ).slice(0, DECADES);

  const throwback = async (decade: string): Promise<Mix | null> =>
    mixOf(
      seededShuffle(
        (await sources.playlistSongs(PLAYLIST_SEARCHES.decade(decade))).slice(0, PLAYLIST_SONGS),
        `${seed}:throwback:${decade}`,
      ),
      owned,
      {
        id: `throwback-${decade}`,
        kind: 'throwback',
        title: say('server.music.mixes.throwback', { decade }),
        detail: say('server.music.mixes.throwbackDetail', { decade }),
      },
    );

  const mood = async ({ id, words, title, detail }: (typeof MOODS)[number]): Promise<Mix | null> =>
    mixOf(
      seededShuffle(
        (await sources.playlistSongs(words)).slice(0, PLAYLIST_SONGS),
        `${seed}:mood:${id}`,
      ),
      owned,
      {
        id: `mood-${id}`,
        kind: 'mood',
        title: title(),
        detail: detail(),
      },
    );

  const made = await Promise.all(
    [
      newToYou,
      deepCuts,
      newReleases,
      ...ids.slice(0, RADIOS).map((artist, at) => async () => radio(artist, at)),
      ...[...genres].map((genre, at) => async () => discovery(genre, at)),
      ...decades.map((decade) => async () => throwback(decade)),
      ...MOODS.map((one) => async () => mood(one)),
    ].map(async (make) => make().catch(() => null)),
  );

  return made.flatMap((mix) => (mix === null ? [] : [mix]));
};

export type { SongSources };

export { buildSuggestedMixes };
